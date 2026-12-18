
import { ClientSecretCredential } from "@azure/identity";
import { Client } from "@microsoft/microsoft-graph-client";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials/index.js";
import type { EmailMessage, EmailSendInfo, EmailTransport } from "../types.js";

export interface MicrosoftGraphConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  sender: string;
}

export function createMicrosoftGraphTransport(
  config: MicrosoftGraphConfig,
): EmailTransport {
  const credential = new ClientSecretCredential(
    config.tenantId,
    config.clientId,
    config.clientSecret,
  );

  const authProvider = new TokenCredentialAuthenticationProvider(
    credential,
    { scopes: ["https://graph.microsoft.com/.default"] },
  );

  const client = Client.initWithMiddleware({ authProvider });

  return {
    name: "microsoft-graph",

    async send(message: EmailMessage): Promise<EmailSendInfo> {
      const graphMessage = {
        subject: message.subject,
        body: {
          contentType: "HTML",
          content: message.html,
        },
        toRecipients: [
          {
            emailAddress: {
              address: message.to,
            },
          },
        ],
        ...(message.replyTo
          ? {
              replyTo: [
                {
                  emailAddress: {
                    address: message.replyTo,
                  },
                },
              ],
            }
          : {}),
        ...(message.attachments?.length
          ? {
              attachments: message.attachments.map((attachment) => ({
                "@odata.type": "#microsoft.graph.fileAttachment",
                name: attachment.filename,
                contentType: attachment.contentType,
                contentBytes: attachment.content.toString("base64"),
              })),
            }
          : {}),
      };

      await client
        .api(`/users/${encodeURIComponent(config.sender)}/sendMail`)
        .post({
          message: graphMessage,
          saveToSentItems: true,
        });

      return {};
    },
  };
}
