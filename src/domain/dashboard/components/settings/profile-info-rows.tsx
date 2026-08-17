import { Separator } from "#/shared/components/ui/separator";
import { EditableRow } from "./editable-row";

export interface ProfileInfoValues {
	name: string;
	email: string;
	phone: string;
	cpf: string;
	cnpj: string;
	cep: string;
	street: string;
	number: string;
	complement: string;
	neighborhood: string;
	city: string;
	uf: string;
}

interface ProfileInfoRowsProps {
	values: ProfileInfoValues;
	onSave?: (field: keyof ProfileInfoValues, value: string) => Promise<void>;
}

export function ProfileInfoRows({ values, onSave }: ProfileInfoRowsProps) {
	const save = (field: keyof ProfileInfoValues) =>
		onSave ? (value: string) => onSave(field, value) : undefined;

	return (
		<div className="flex flex-col space-y-2">
			<div className="flex flex-col space-y-4">
				<span className="text-lg font-bold">Sobre</span>
				<div className="shrink-0 border rounded-lg p-4">
					<EditableRow label="Nome" value={values.name} onSave={save("name")} />
					<Separator className="opacity-20" />
					<EditableRow
						label="Email"
						value={values.email}
						inputType="email"
						onSave={save("email")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Telefone"
						value={values.phone}
						inputType="tel"
						placeholder="(00) 00000-0000"
						format="phone"
						onSave={save("phone")}
					/>
				</div>
			</div>

			<div className="flex flex-col space-y-4 mt-4">
				<span className="text-lg font-bold">Documentos</span>
				<div className="shrink-0 border rounded-lg p-4">
					<EditableRow
						label="CPF"
						value={values.cpf}
						placeholder="000.000.000-00"
						format="cpf"
						onSave={save("cpf")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="CNPJ"
						value={values.cnpj}
						placeholder="00.000.000/0000-00"
						format="cnpj"
						onSave={save("cnpj")}
					/>
				</div>
			</div>

			<div className="flex flex-col space-y-4 mt-4">
				<span className="text-lg font-bold">Endereço</span>
				<div className="shrink-0 border rounded-lg p-4">
					<EditableRow
						label="CEP"
						value={values.cep}
						placeholder="00000-000"
						format="cep"
						onSave={save("cep")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Rua"
						value={values.street}
						onSave={save("street")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Número"
						value={values.number}
						onSave={save("number")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Complemento"
						value={values.complement}
						onSave={save("complement")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Bairro"
						value={values.neighborhood}
						onSave={save("neighborhood")}
					/>
					<Separator className="opacity-20" />
					<EditableRow
						label="Cidade"
						value={values.city}
						onSave={save("city")}
					/>
					<Separator className="opacity-20" />
					<EditableRow label="UF" value={values.uf} onSave={save("uf")} />
				</div>
			</div>
		</div>
	);
}
