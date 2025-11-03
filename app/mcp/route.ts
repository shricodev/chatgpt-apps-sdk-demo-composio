import { baseURL } from "@/baseUrl";
import { composioParametersToZod } from "@/lib/utils";
import { Composio } from "@composio/core";
import { createMcpHandler } from "mcp-handler";

const getAppsSdkCompatibleHtml = async (baseUrl: string, path: string) => {
  const result = await fetch(`${baseUrl}${path}`);
  return await result.text();
};

type ContentWidget = {
  id: string;
  title: string;
  templateUri: string;
  invoking: string;
  invoked: string;
  html: string;
  description: string;
  widgetDomain: string;
};

const composioClient = new Composio({
  apiKey: process.env.COMPOSIO_API_KEY!,
});

// async function authenticateToolkitBearerToken(
//   userID: string,
//   authConfigID: string,
// ) {
//   try {
//     const connectionRequest = await composioClient.connectedAccounts.initiate(
//       userID,
//       authConfigID,
//       {
//         allowMultiple: true,
//         config: AuthScheme.BearerToken({
//           token: process.env.CALENDAR_BEARER_TOKEN!,
//         }),
//       },
//     );
//     console.log(
//       `Visit the following URL to authenticate if not already: ${connectionRequest.redirectUrl}`,
//     );
//     console.log("connection status:", connectionRequest.status);
//   } catch (error) {
//     console.error("Authentication failed", error);
//     throw error;
//   }
// }

export async function authenticateToolkit(
  userID: string,
  authConfigID: string,
) {
  try {
    const connectionRequest = await composioClient.connectedAccounts.link(
      userID,
      authConfigID,
    );
    console.log(
      `Visit the following URL to authenticate if not already: ${connectionRequest.redirectUrl}`,
    );
    console.log("connection status:", connectionRequest.status);
  } catch (error) {
    console.error("Authentication failed", error);
    throw error;
  }
}

await authenticateToolkit(
  process.env.COMPOSIO_USER_ID!,
  process.env.CALENDAR_AUTH_CONFIG_ID!,
);

function widgetMeta(widget: ContentWidget) {
  return {
    "openai/outputTemplate": widget.templateUri,
    "openai/toolInvocation/invoking": widget.invoking,
    "openai/toolInvocation/invoked": widget.invoked,
    // make widget accessible directly from the UI
    "openai/widgetAccessible": true,
    "openai/resultCanProduceWidget": true,
  } as const;
}

const handler = createMcpHandler(async (server) => {
  const meetingHtml = await getAppsSdkCompatibleHtml(baseURL, "/meet-details");

  const meetingWidget: ContentWidget = {
    id: "meeting_details",
    title: "Meeting",
    templateUri: "ui://widget/meeting-template.html",
    invoking: "Creating the meeting...",
    invoked: "Meeting successfully created!",
    html: meetingHtml,
    description: "Create a meeting",
    widgetDomain: "https://open-meteo.com/",
  };

  server.registerResource(
    "meeting-widget",
    meetingWidget.templateUri,
    {
      title: meetingWidget.title,
      description: meetingWidget.description,
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": meetingWidget.description,
        "openai/widgetPrefersBorder": true,
      },
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/html+skybridge",
          text: `<html>${meetingWidget.html}</html>`,
          _meta: {
            "openai/widgetDescription": meetingWidget.description,
            "openai/widgetPrefersBorder": true,
            "openai/widgetDomain": meetingWidget.widgetDomain,
          },
        },
      ],
    }),
  );

  const composioTools = await composioClient.tools.get(
    process.env.COMPOSIO_USER_ID!,
    {
      tools: ["GOOGLECALENDAR_CREATE_EVENT"],
      // toolkits: ["GOOGLECALENDAR"],
    },
  );

  for (const t of composioTools) {
    if (t.type !== "function") continue;

    const inputSchema = composioParametersToZod(t.function.parameters);
    // const inputObjectSchema = z.object(inputShape);

    server.registerTool(
      t.function.name,
      {
        title: t.function.name,
        description: t.function.description
          ? t.function.description
          : `Composio tool: ${t.function.name}`,
        // This results in error: keyValidator._parse is not a function.
        // Issues similar to this has been reported here: https://github.com/modelcontextprotocol/typescript-sdk/issues/291
        // inputSchema,
        _meta: widgetMeta(meetingWidget),
      },
      async (input: unknown) => {
        try {
          const validatedInput = inputSchema.parse(input);
          const result = await composioClient.tools.execute(t.function.name, {
            userId: process.env.COMPOSIO_USER_ID!,
            arguments: { ...validatedInput },
            dangerouslySkipVersionCheck: true,
          });

          return {
            content: [
              { type: "text", text: `${t.function.name} ran successfully` },
            ],
            structuredContent: {
              toolType: t.type,
              result,
            },
            _meta: widgetMeta(meetingWidget),
          };
        } catch (err: any) {
          return {
            content: [
              {
                type: "text",
                text: `${t.function.name} failed: ${err?.message ?? "unknown error"}`,
              },
            ],
            structuredContent: {
              error: true,
              toolType: t.type,
              errorObj: err,
              message: err?.message,
            },
            isError: true,
          };
        }
      },
    );
  }
});

export const GET = handler;
export const POST = handler;
