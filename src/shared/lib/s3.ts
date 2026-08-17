import { AwsClient } from "aws4fetch";
import { requireEnv } from "./env";

const PRESIGNED_URL_EXPIRES_IN_SECONDS = 300;

function getClient() {
	return new AwsClient({
		accessKeyId: requireEnv("S3_ACCESS_KEY_ID"),
		secretAccessKey: requireEnv("S3_SECRET_ACCESS_KEY"),
		region: requireEnv("S3_REGION"),
		service: "s3",
	});
}

function objectUrl(key: string): string {
	const bucket = requireEnv("S3_BUCKET");
	const region = requireEnv("S3_REGION");
	return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

/**
 * URL pré-assinada de upload (seção 5.6): o arquivo vai direto do client
 * para o S3, sem passar pelo Worker. Quem chama isto já validou
 * sessão/token, tipo e tamanho antes — a URL em si não impõe nada disso,
 * só autoriza o PUT daquela chave por `PRESIGNED_URL_EXPIRES_IN_SECONDS`.
 */
export async function createPresignedUploadUrl(
	key: string,
	contentType: string,
): Promise<{ uploadUrl: string; publicUrl: string }> {
	const client = getClient();
	const url = new URL(objectUrl(key));
	url.searchParams.set(
		"X-Amz-Expires",
		String(PRESIGNED_URL_EXPIRES_IN_SECONDS),
	);

	const signed = await client.sign(url.toString(), {
		method: "PUT",
		headers: { "content-type": contentType },
		aws: { signQuery: true },
	});

	return { uploadUrl: signed.url, publicUrl: objectUrl(key) };
}

export function publicObjectUrl(key: string): string {
	return objectUrl(key);
}

/**
 * Upload direto do servidor (sem presigned URL) — só para arquivos que o
 * próprio Worker gera, como o PDF assinado final (seção 5.6). Uploads de
 * cliente (parceiro, equipe, cliente final) continuam usando
 * `createPresignedUploadUrl`, nunca passando o binário pelo servidor.
 */
export async function uploadObject(
	key: string,
	body: ArrayBuffer,
	contentType: string,
): Promise<string> {
	const client = getClient();
	await client.fetch(objectUrl(key), {
		method: "PUT",
		headers: { "content-type": contentType },
		body,
	});
	return objectUrl(key);
}
