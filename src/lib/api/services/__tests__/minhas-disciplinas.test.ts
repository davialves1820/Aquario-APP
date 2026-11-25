import { api } from "@/lib/api/api-client";
import { minhasDisciplinasService, toSalvarInput } from "@/lib/api/services/minhas-disciplinas";
import { makeDisciplina } from "@/test-utils/disciplinas";

jest.mock("@/lib/api/api-client", () => ({ api: { get: jest.fn(), put: jest.fn() } }));

describe("minhasDisciplinasService", () => {
  it("busca as disciplinas do semestre ativo", async () => {
    const response = { semestreLetivoId: "s1", disciplinas: [] };
    jest.mocked(api.get).mockResolvedValueOnce(response);

    await expect(minhasDisciplinasService.doSemestreAtivo()).resolves.toBe(response);
    expect(api.get).toHaveBeenCalledWith("/usuarios/me/semestres/ativo/disciplinas");
  });

  it("substitui a lista do semestre ativo", async () => {
    const response = { semestreLetivoId: "s1", disciplinas: [] };
    jest.mocked(api.put).mockResolvedValueOnce(response);
    const disciplinas = [{ codigoDisciplina: "CI001", turma: "01", horario: "35T23" }];

    await expect(minhasDisciplinasService.salvarSemestreAtivo(disciplinas)).resolves.toBe(response);
    expect(api.put).toHaveBeenCalledWith("/usuarios/me/semestres/ativo/disciplinas", {
      disciplinas,
    });
  });

  it("busca disciplinas cadastradas sem enviar o token", async () => {
    const disciplinas = [{ id: "d1", codigo: "CI001", nome: "Cálculo I" }];
    jest.mocked(api.get).mockResolvedValueOnce({ disciplinas });

    await expect(minhasDisciplinasService.buscarDisciplinas("cálc")).resolves.toBe(disciplinas);
    expect(api.get).toHaveBeenCalledWith("/disciplinas/search?q=c%C3%A1lc", { auth: false });
  });

  it("converte um registro salvo no formato de envio", () => {
    expect(toSalvarInput(makeDisciplina({ codigoPaas: 7 }))).toEqual({
      codigoDisciplina: "CI001",
      turma: "01",
      docente: "Prof. Ana",
      horario: "35T23",
      codigoPaas: 7,
    });
  });
});
