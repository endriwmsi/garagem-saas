const BRAND_NAME = "Abyo";
const ACCENT_COLOR = "#39d59f";

function renderLayout(preheader: string, bodyHtml: string): string {
	return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:0;background-color:#f2f2f2;font-family:Arial,Helvetica,sans-serif;">
    <span style="display:none;font-size:1px;color:#f2f2f2;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${preheader}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2f2f2;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background-color:${ACCENT_COLOR};padding:20px 32px;">
                <span style="font-size:20px;font-weight:bold;color:#ffffff;">${BRAND_NAME}</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;color:#1f2937;font-size:14px;line-height:1.6;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background-color:#f9fafb;color:#9ca3af;font-size:12px;">
                Este é um e-mail automático da plataforma ${BRAND_NAME}. Se você não reconhece essa ação, pode ignorar esta mensagem.
                <br/><br/>
                Este endereço não é monitorado — não responda este e-mail.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderButton(url: string, label: string): string {
	return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="border-radius:6px;background-color:${ACCENT_COLOR};">
        <a href="${url}" style="display:inline-block;padding:12px 24px;color:#ffffff;font-weight:bold;text-decoration:none;font-size:14px;">${label}</a>
      </td>
    </tr>
  </table>`;
}

function renderLinkFallback(url: string): string {
	return `<p style="font-size:12px;color:#6b7280;word-break:break-all;">Se o botão não funcionar, copie e cole este link no navegador:<br/><a href="${url}" style="color:${ACCENT_COLOR};">${url}</a></p>`;
}

export function resetPasswordEmail({ url }: { url: string }) {
	return {
		subject: "Redefinição de senha",
		html: renderLayout(
			"Redefina sua senha de acesso à plataforma.",
			`<p>Olá,</p>
      <p>Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para escolher uma nova senha:</p>
      ${renderButton(url, "Redefinir senha")}
      ${renderLinkFallback(url)}
      <p>Se você não solicitou essa redefinição, ignore este e-mail — sua senha continua a mesma.</p>`,
		),
	};
}

function renderOtpCode(otp: string): string {
	return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="border-radius:6px;background-color:#f9fafb;border:1px solid #e5e7eb;padding:16px 32px;">
        <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1f2937;">${otp}</span>
      </td>
    </tr>
  </table>`;
}

export function emailVerificationOtpEmail({ otp }: { otp: string }) {
	return {
		subject: "Confirme seu e-mail",
		html: renderLayout(
			"Use o código abaixo para confirmar seu e-mail.",
			`<p>Olá,</p>
      <p>Use o código abaixo para confirmar seu endereço de e-mail e concluir seu cadastro:</p>
      ${renderOtpCode(otp)}
      <p>O código expira em 5 minutos. Se você não solicitou essa confirmação, ignore este e-mail.</p>`,
		),
	};
}

export function seatInviteEmail({
	url,
	expiresInDays,
}: {
	url: string;
	expiresInDays: number;
}) {
	return {
		subject: "Convite para a equipe",
		html: renderLayout(
			"Você foi convidado para fazer parte da equipe.",
			`<p>Olá,</p>
      <p>Você foi convidado para fazer parte da equipe na plataforma ${BRAND_NAME}.</p>
      ${renderButton(url, "Aceitar convite")}
      ${renderLinkFallback(url)}
      <p>Este convite expira em ${expiresInDays} dia(s).</p>`,
		),
	};
}

export function subscriptionExpiringEmail({
	name,
	planName,
	remainingDays,
}: {
	name: string;
	planName: string;
	remainingDays: number;
}) {
	return {
		subject: "Sua assinatura está prestes a vencer",
		html: renderLayout(
			`Sua assinatura vence em ${remainingDays} dia(s).`,
			`<p>Olá, ${name}.</p>
      <p>Sua assinatura do plano <strong>${planName}</strong> vence em ${remainingDays} dia(s). Renove para não perder acesso à plataforma, sua rede de parceiros e comissões.</p>`,
		),
	};
}

export function userInactivityWarningEmail({
	name,
	thresholdDays,
}: {
	name: string;
	thresholdDays: number;
}) {
	return {
		subject: "Você está inativo na plataforma",
		html: renderLayout(
			`Você está inativo há ${thresholdDays} dias.`,
			`<p>Olá, ${name}.</p>
      <p>Você está inativo há ${thresholdDays} dias. Ao completar 90 dias sem login, suas comissões serão suspensas e sua rede de indicados será desconectada de você.</p>`,
		),
	};
}

export function acaoPaymentPendingEmail({
	name,
	acaoNome,
	remainingHours,
	count,
	totalLabel,
}: {
	name: string;
	acaoNome: string;
	remainingHours: number;
	count: number;
	totalLabel: string;
}) {
	return {
		subject: `A ação "${acaoNome}" encerra em breve — pagamento pendente`,
		html: renderLayout(
			`A ação "${acaoNome}" encerra em ${remainingHours}h e você tem solicitações não pagas.`,
			`<p>Olá, ${name}.</p>
      <p>A ação <strong>${acaoNome}</strong> encerra em aproximadamente ${remainingHours} hora(s) e você tem ${count} solicitação(ões) ainda não paga(s), no valor total de <strong>${totalLabel}</strong>.</p>
      <p>Esses serviços exigem pagamento antecipado — sem o pagamento antes do encerramento, as solicitações não serão processadas. Acesse a plataforma e pague o quanto antes.</p>`,
		),
	};
}

export function userInactivitySuspendedEmail({
	name,
	thresholdDays,
}: {
	name: string;
	thresholdDays: number;
}) {
	return {
		subject: "Sua conta foi suspensa por inatividade",
		html: renderLayout(
			`Você está inativo há ${thresholdDays} dias.`,
			`<p>Olá, ${name}.</p>
      <p>Você está inativo há ${thresholdDays} dias. Suas comissões foram suspensas e sua rede de indicados foi reconectada ao topo da plataforma. Faça login para reverter essa situação junto ao suporte.</p>`,
		),
	};
}
