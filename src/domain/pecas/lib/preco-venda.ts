/**
 * Único ponto de cálculo de `precoVendaCentavos` — nunca aceito direto do
 * client. `margemValor` é basis points (1/100 de %, ex.: 2550 = 25,50%)
 * quando `margemTipo = "percentual"`, ou centavos quando `"fixo"`.
 */
export function calcularPrecoVenda(
	precoCustoCentavos: number,
	margemTipo: "percentual" | "fixo",
	margemValor: number,
): number {
	if (margemTipo === "fixo") {
		return precoCustoCentavos + margemValor;
	}
	return Math.round(precoCustoCentavos * (1 + margemValor / 10000));
}
