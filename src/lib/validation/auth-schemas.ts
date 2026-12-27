import { z } from "zod";

/**
 * Validações dos formulários de autenticação. Espelham
 * `src/lib/server/api-schemas/auth.ts` e as regras de `register.ts` do backend,
 * para dar feedback imediato sem ida ao servidor.
 */
const ALLOWED_EMAIL_SUFFIX = ".ufpb.br";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Informe seu e-mail.")
  .pipe(z.email("E-mail inválido."));

export const loginSchema = z.object({
  email: emailSchema,
  senha: z.string().min(1, "Informe sua senha."),
});

export const emailOnlySchema = z.object({ email: emailSchema });

export const registerSchema = z
  .object({
    nome: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres."),
    email: emailSchema.refine(
      email => (email.split("@")[1] ?? "").endsWith(ALLOWED_EMAIL_SUFFIX),
      "Use seu e-mail institucional (@...ufpb.br)."
    ),
    senha: z
      .string()
      .min(8, "Senha deve ter pelo menos 8 caracteres.")
      .max(128, "Senha deve ter no máximo 128 caracteres."),
    confirmarSenha: z.string(),
    centroId: z.string().min(1, "Selecione seu centro."),
    cursoId: z.string().min(1, "Selecione seu curso."),
  })
  .refine(data => data.senha === data.confirmarSenha, {
    message: "As senhas não coincidem.",
    path: ["confirmarSenha"],
  });

export const editarPerfilSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres.")
    .max(120, "Nome deve ter no máximo 120 caracteres."),
  centroId: z.string().min(1, "Selecione seu centro."),
  cursoId: z.string().min(1, "Selecione seu curso."),
});

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** Valida e devolve os dados ou o primeiro erro de cada campo. */
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown
):
  | { data: z.output<S>; errors?: undefined }
  | { data?: undefined; errors: FieldErrors<z.input<S>> } {
  const result = schema.safeParse(values);
  if (result.success) {
    return { data: result.data };
  }
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    errors[key] ??= issue.message;
  }
  return { errors: errors as FieldErrors<z.input<S>> };
}
