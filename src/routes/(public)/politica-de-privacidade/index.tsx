import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/(public)/politica-de-privacidade/")({
	head: () => ({
		meta: [
			{ title: "Política de privacidade — Abyo" },
			{
				name: "description",
				content: "Política de privacidade da plataforma.",
			},
		],
	}),
	component: RouteComponent,
});

const CONTRATANTE_NOME = "REATIVE+";
const CONTRATANTE_CNPJ = "37.813.753/0001-26";
const CONTRATANTE_CONTATO = "[contato@reativemais.com.br]";

const DESENVOLVEDORA_NOME = "ENDRIW MORAES SCHIAVENATO";
const DESENVOLVEDORA_CNPJ = "50.076.646/0001-20";

const ULTIMA_ATUALIZACAO = "03 de Agosto de 2026";

function RouteComponent() {
	return (
		<div className="mx-auto max-w-3xl space-y-10 p-8">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold">Política de privacidade</h1>
				<p className="text-muted-foreground text-sm">
					Última atualização: {ULTIMA_ATUALIZACAO}
				</p>
			</div>

			<nav className="flex gap-4 text-sm text-muted-foreground">
				<Link to="/termos-e-condicoes" className="hover:underline">
					Termos e condições
				</Link>
			</nav>

			<section className="space-y-2 rounded-lg border p-4 text-sm">
				<p>
					<span className="font-medium">
						Empresa contratante (controladora dos dados):
					</span>{" "}
					{CONTRATANTE_NOME}, inscrita no CNPJ sob o nº {CONTRATANTE_CNPJ}.
				</p>
				<p>
					<span className="font-medium">
						Empresa desenvolvedora da plataforma (operadora):
					</span>{" "}
					{DESENVOLVEDORA_NOME}, inscrita no CNPJ sob o nº {DESENVOLVEDORA_CNPJ}
					.
				</p>
			</section>

			<div className="space-y-8 text-sm leading-relaxed">
				<section className="space-y-2">
					<h2 className="text-lg font-medium">1. Quem trata os seus dados</h2>
					<p>
						Esta plataforma é operada por {CONTRATANTE_NOME} ("Contratante"),
						responsável por decidir a finalidade do tratamento dos dados
						pessoais coletados. A plataforma (software e infraestrutura) é
						desenvolvida e mantida por {DESENVOLVEDORA_NOME} ("Desenvolvedor"),
						que trata os dados exclusivamente em nome da Contratante, para fins
						de operação técnica do sistema.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">2. Dados coletados</h2>
					<p>
						Coletamos os dados fornecidos diretamente pelo usuário, entre eles:
					</p>
					<ul className="list-disc space-y-1 pl-5">
						<li>
							Dados de cadastro: nome, e-mail, telefone, documento (CPF/CNPJ);
						</li>
						<li>
							Dados de rede de indicação: quem indicou o usuário e quem ele
							indicou;
						</li>
						<li>
							Dados financeiros necessários ao processamento de pagamentos PIX e
							comissões;
						</li>
						<li>
							Dados de solicitações de serviço e documentos enviados/assinados
							na plataforma;
						</li>
						<li>
							Dados de uso e acesso à plataforma (login, atividade,
							dispositivo).
						</li>
					</ul>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">
						3. Finalidade e uso dos dados de cadastro
					</h2>
					<p>
						Os dados informados no cadastro são utilizados exclusivamente para
						fins de <span className="font-medium">controle interno</span> da
						plataforma — identificação do usuário, gestão da conta, organização
						da rede de indicação, processamento de comissões, pagamentos e
						comunicação sobre o serviço. Esses dados{" "}
						<span className="font-medium">
							não são disponibilizados, exibidos ou compartilhados com outros
							usuários
						</span>{" "}
						da plataforma, sendo acessíveis apenas pela equipe autorizada da
						Contratante para as finalidades aqui descritas.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">
						4. Compartilhamento com terceiros
					</h2>
					<p>
						Os dados podem ser compartilhados com prestadores de serviço
						estritamente necessários à operação da plataforma, como gateway de
						pagamento PIX (para processar cobranças) e provedor de e-mail
						transacional (para envio de notificações), sempre limitado ao
						necessário para a prestação desses serviços. Não há venda de dados
						pessoais a terceiros.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">5. Armazenamento e segurança</h2>
					<p>
						Os dados são armazenados em infraestrutura com controles de acesso
						técnicos e administrativos apropriados, sendo mantidos pelo tempo
						necessário ao cumprimento das finalidades descritas nesta política
						ou de obrigações legais aplicáveis.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">6. Direitos do titular</h2>
					<p>
						Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), o
						usuário pode solicitar a confirmação, o acesso, a correção ou a
						exclusão de seus dados pessoais, entre outros direitos previstos em
						lei. Solicitações relacionadas aos dados pessoais devem ser
						encaminhadas à Contratante, pelo contato {CONTRATANTE_CONTATO}.
					</p>
				</section>

				<section className="space-y-2 border-t pt-6">
					<h2 className="text-lg font-medium">
						7. Papel da empresa desenvolvedora da plataforma
					</h2>
					<p>
						A {DESENVOLVEDORA_NOME} atua unicamente como operadora técnica,
						processando os dados em conformidade com as instruções da
						Contratante e exclusivamente para viabilizar o funcionamento da
						plataforma. Toda decisão sobre finalidade, retenção e uso dos dados
						coletados no cadastro é de responsabilidade da Contratante. Dúvidas,
						solicitações ou reclamações relacionadas ao tratamento de dados no
						contexto do serviço prestado devem ser dirigidas diretamente à
						Contratante, não cabendo à Desenvolvedora qualquer responsabilidade
						sobre o uso que a Contratante faça desses dados.
					</p>
					<p>
						<span className="font-medium">7.1.</span> A marca e o nome "Abyo",
						bem como quaisquer elementos de identidade visual associados à
						plataforma enquanto produto de software, são de propriedade
						exclusiva da Desenvolvedora. Apenas a Desenvolvedora está
						autorizada a utilizar, divulgar ou promover o nome "Abyo". É
						vedado à Contratante apresentar, divulgar ou comercializar a
						plataforma como sendo de sua própria autoria ou titularidade,
						sendo obrigatório informar a seus clientes e usuários que se trata
						de uma plataforma white-label, desenvolvida por terceiros (a
						Desenvolvedora).
					</p>
					<p>
						<span className="font-medium">7.2.</span> O código-fonte, a
						estrutura e demais artefatos de desenvolvimento da plataforma são
						mantidos em repositório privado de propriedade da Desenvolvedora.
						Em caso de disputa, denúncia ou questionamento sobre a titularidade
						do desenvolvimento da plataforma, a Desenvolvedora poderá exibir
						registros de desenvolvimento (histórico de commits, datas e
						atualizações, entre outras evidências técnicas) como prova de
						autoria e titularidade do código.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">8. Alterações desta política</h2>
					<p>
						Esta política pode ser atualizada a qualquer momento. Alterações
						relevantes serão comunicadas por meio da própria plataforma.
					</p>
				</section>
			</div>
		</div>
	);
}
