import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/(public)/termos-e-condicoes/")({
	head: () => ({
		meta: [
			{ title: "Termos e condições — Abyo" },
			{
				name: "description",
				content: "Termos e condições de uso da plataforma.",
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

const ULTIMA_ATUALIZACAO = "04 de Agosto de 2026";

function RouteComponent() {
	return (
		<div className="mx-auto max-w-3xl space-y-10 p-8">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold">Termos e condições de uso</h1>
				<p className="text-muted-foreground text-sm">
					Última atualização: {ULTIMA_ATUALIZACAO}
				</p>
			</div>

			<nav className="flex gap-4 text-sm text-muted-foreground">
				<Link to="/politica-de-privacidade" className="hover:underline">
					Política de privacidade
				</Link>
			</nav>

			<section className="space-y-2 rounded-lg border p-4 text-sm">
				<p>
					<span className="font-medium">
						Empresa contratante (prestadora do serviço):
					</span>{" "}
					{CONTRATANTE_NOME}, inscrita no CNPJ sob o nº {CONTRATANTE_CNPJ}.
				</p>
				<p>
					<span className="font-medium">
						Empresa desenvolvedora da plataforma:
					</span>{" "}
					{DESENVOLVEDORA_NOME}, inscrita no CNPJ sob o nº {DESENVOLVEDORA_CNPJ}
					.
				</p>
			</section>

			<div className="space-y-8 text-sm leading-relaxed">
				<section className="space-y-2">
					<h2 className="text-lg font-medium">1. Objeto</h2>
					<p>
						A plataforma é operada por {CONTRATANTE_NOME} ("Contratante") e tem
						por finalidade a revenda e intermediação de serviços de recuperação
						de crédito, incluindo o cadastro de parceiros revendedores
						("members"), a rede de indicação multinível, o catálogo de serviços,
						o envio de solicitações de serviço a clientes finais e o pagamento
						via PIX. Ao criar uma conta e utilizar a plataforma, o usuário
						declara ter lido, compreendido e aceitado integralmente estes
						termos.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">2. Cadastro e conta</h2>
					<p>
						O usuário é responsável pela veracidade das informações fornecidas
						no cadastro e pela guarda de suas credenciais de acesso. A
						Contratante pode suspender ou encerrar contas que forneçam
						informações falsas, violem estes termos ou pratiquem fraude.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">
						3. Rede de indicação e comissões
					</h2>
					<p>
						Members podem indicar novos parceiros, formando uma rede de
						indicação multinível na qual comissões são distribuídas conforme a
						estrutura vigente na plataforma.
					</p>
					<p>
						<span className="font-medium">3.1.</span> Para realizar saques de
						comissões e para indicar novos parceiros, o member deve possuir
						assinatura ativa em algum dos planos disponibilizados pela
						plataforma. Members sem plano ativo não podem sacar comissões nem
						cadastrar novas indicações até regularizarem sua assinatura.
					</p>
					<p>
						<span className="font-medium">3.2.</span> Caso um member permaneça
						inativo na plataforma por período igual ou superior a 90 (noventa)
						dias, todos os parceiros por ele indicados serão automaticamente
						revertidos para a condição de indicados diretos da plataforma,
						deixando de integrar a rede de indicação do member inativo. Nessa
						hipótese, o member inativo perde o direito a comissões futuras
						geradas pelos parceiros revertidos, bem como o direito de indicar
						novos parceiros, até que reative sua assinatura.
					</p>
					<p>
						<span className="font-medium">3.3.</span> Considera-se inatividade a
						ausência de assinatura ativa e/ou de uso da plataforma pelo período
						indicado no item 3.2, conforme critérios definidos pela Contratante.
					</p>
					<p>
						<span className="font-medium">3.4.</span> Caso um member permaneça
						inativo por período igual ou superior a 2 (dois) meses, o saldo
						disponível para saque ainda não retirado poderá ser revertido pela
						Contratante, conforme critérios de inatividade definidos no item
						3.3. O member será notificado dentro da plataforma quando essa
						reversão ocorrer.
					</p>
					<p>
						<span className="font-medium">3.5.</span> No mesmo período de
						inatividade indicado no item 3.4, os parceiros por ele indicados
						também serão revertidos para a condição de indicados diretos da
						plataforma, deixando de integrar a rede de indicação do member
						inativo, aplicando-se a esse caso o mesmo efeito previsto no item
						3.2.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">4. Assinatura e planos</h2>
					<p>
						O acesso a determinadas funcionalidades da plataforma depende de
						assinatura paga, renovada manualmente pelo próprio member a cada
						ciclo. Não há cobrança recorrente automática: o vencimento do ciclo
						encerra o acesso às funcionalidades vinculadas ao plano até que o
						pagamento seja realizado novamente.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">5. Pagamentos</h2>
					<p>
						Pagamentos de solicitações de serviço e de assinaturas são
						processados via PIX por meio de gateway de pagamento integrado à
						plataforma. A confirmação do pagamento é automática após a
						compensação da transação.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">
						6. Responsabilidade pela execução dos serviços
					</h2>
					<p>
						Os serviços de recuperação de crédito ofertados por meio da
						plataforma são prestados diretamente pela Contratante (
						{CONTRATANTE_NOME}). A execução, prazo, qualidade e resultado desses
						serviços são de responsabilidade exclusiva da Contratante.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">7. Uso dos dados de cadastro</h2>
					<p>
						Os dados informados no cadastro são utilizados exclusivamente para
						fins de controle interno da plataforma (identificação do usuário,
						gestão da rede de indicação, processamento de comissões e
						pagamentos) e não são disponibilizados a outros usuários. Mais
						detalhes na{" "}
						<Link
							to="/politica-de-privacidade"
							className="underline underline-offset-2"
						>
							política de privacidade
						</Link>
						.
					</p>
				</section>

				<section className="space-y-2">
					<h2 className="text-lg font-medium">8. Alterações destes termos</h2>
					<p>
						Estes termos podem ser atualizados a qualquer momento pela
						Contratante. O uso continuado da plataforma após a publicação de
						alterações implica aceitação dos novos termos.
					</p>
				</section>

				<section className="space-y-2 border-t pt-6">
					<h2 className="text-lg font-medium">
						9. Da plataforma e da empresa desenvolvedora
					</h2>
					<p>
						A plataforma (software, infraestrutura e funcionalidades) é
						desenvolvida e mantida por {DESENVOLVEDORA_NOME}, inscrita no CNPJ
						nº {DESENVOLVEDORA_CNPJ} ("Desenvolvedor"), que atua exclusivamente
						como fornecedora de tecnologia contratada pela Contratante, sem
						qualquer participação na prestação, execução ou resultado dos
						serviços de recuperação de crédito ofertados na plataforma.
					</p>
					<p>
						<span className="font-medium">9.1.</span> A Desenvolvedora não se
						responsabiliza, em nenhuma hipótese, pela eventual não entrega de
						resultado, atraso, inadequação ou qualquer falha relacionada à
						prestação dos serviços oferecidos pela Contratante. Toda e qualquer
						dúvida, reclamação ou questionamento relacionado ao serviço de
						recuperação de crédito prestado pela Contratante deve ser dirigido
						diretamente a ela, pelo contato {CONTRATANTE_CONTATO}, não cabendo à
						Desenvolvedora qualquer responsabilidade ou intermediação nessas
						questões.
					</p>
					<p>
						<span className="font-medium">9.2.</span> A responsabilidade da
						Desenvolvedora limita-se estritamente ao funcionamento técnico da
						plataforma enquanto ferramenta de software.
					</p>
					<p>
						<span className="font-medium">9.3.</span> A marca e o nome "Abyo",
						bem como quaisquer elementos de identidade visual associados à
						plataforma enquanto produto de software, são de propriedade
						exclusiva da Desenvolvedora. Apenas a Desenvolvedora está autorizada
						a utilizar, divulgar ou promover o nome "Abyo". É vedado à
						Contratante apresentar, divulgar ou comercializar a plataforma como
						sendo de sua própria autoria ou titularidade, sendo obrigatório
						informar a seus clientes e usuários que se trata de uma plataforma
						white-label, desenvolvida por terceiros (a Desenvolvedora). O uso
						indevido do nome "Abyo" pela Contratante constitui violação destes
						termos, sujeitando-a às medidas cabíveis.
					</p>
					<p>
						<span className="font-medium">9.4.</span> O código-fonte, a
						estrutura e demais artefatos de desenvolvimento da plataforma são
						mantidos em repositório privado de propriedade da Desenvolvedora. Em
						caso de disputa, denúncia ou questionamento sobre a titularidade do
						desenvolvimento da plataforma, a Desenvolvedora poderá exibir
						registros de desenvolvimento (histórico de commits, datas e
						atualizações, entre outras evidências técnicas) como prova de
						autoria e titularidade do código.
					</p>
				</section>
			</div>
		</div>
	);
}
