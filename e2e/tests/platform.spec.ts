import fs from "fs";
import { expect, test } from "@playwright/test";
import { API_URL, apiAs, lastEmailTo, linkPathFromEmail, login, newSession, register, runtimeProblems, Session } from "./support";

const uid = Date.now().toString().slice(-6);
/** Texto do contador do sino ("9+" a partir de 10). */
const badgeText = (unread: number) => (unread > 9 ? "9+" : String(unread));
const courseTitle = `Curso E2E ${uid}`;

let ana: Session;   // instrutora autora
let bia: Session;   // aluna
let caio: Session;  // outro instrutor
let admin: Session;
let courseId: string;
let verificationCode: string;
let pathId: string;

test.describe.serial("Educarize de ponta a ponta", () => {
  test.beforeAll(async ({ browser }) => {
    ana = await newSession(browser, "ana");
    bia = await newSession(browser, "bia");
    caio = await newSession(browser, "caio");
    admin = await newSession(browser, "admin");
  });

  test("cadastro e menus por papel", async ({ browser }) => {
    const anon = await newSession(browser, "anon");
    await anon.page.goto("/register");
    await expect(anon.page.locator("#role option")).toHaveText(["Aluno", "Instrutor"].map((t) => new RegExp(t, "i")));
    expect(await anon.page.$$eval("#role option", (os) => os.map((o) => (o as HTMLOptionElement).value))).toEqual([
      "STUDENT",
      "INSTRUCTOR",
    ]);
    // Validação no navegador com as mesmas regras e mensagens da API.
    await anon.page.getByRole("button", { name: "Criar conta" }).click();
    await expect(anon.page.getByText("Nome é obrigatório")).toBeVisible();
    await expect(anon.page.getByText("Email é obrigatório")).toBeVisible();
    await expect(anon.page.getByText("Senha deve ter pelo menos 6 caracteres")).toBeVisible();
    await anon.page.fill("#email", "sem-arroba");
    await anon.page.getByRole("button", { name: "Criar conta" }).click();
    await expect(anon.page.getByText("Email inválido")).toBeVisible();

    await register(ana, "Ana Instrutora", `ana${uid}@e2e.test`, "INSTRUCTOR");
    await expect(ana.page.getByRole("link", { name: "Meus Cursos" })).toBeVisible();
    // O papel aparece em português, nunca o valor da API ("INSTRUCTOR").
    await expect(ana.page.locator(".user-info small")).toHaveText("Instrutor");
    await register(bia, "Bia Aluna", `bia${uid}@e2e.test`, "STUDENT");
    await expect(bia.page.getByRole("link", { name: "Meus Cursos" })).toHaveCount(0);
    await register(caio, "Caio Instrutor", `caio${uid}@e2e.test`, "INSTRUCTOR");
    await login(admin, "admin@e2e.test", "admin123");
    await expect(admin.page.getByRole("link", { name: "Usuários" })).toBeVisible();

    // As guardas de rota valem para quem digita o endereço: sem sessão vai ao login; sem o papel, ao catálogo.
    await anon.page.goto("/instructor/courses");
    await anon.page.waitForURL("**/login");
    await bia.page.goto("/instructor/courses");
    await bia.page.waitForURL("**/catalog");
    await bia.page.goto("/admin/users");
    await bia.page.waitForURL("**/catalog");
    await ana.page.goto("/admin/users");
    await ana.page.waitForURL("**/catalog");
    await ana.page.goto("/instructor");
    await ana.page.waitForURL("**/instructor/dashboard");
  });

  test("aluna confirma o e-mail pelo link recebido", async () => {
    const p = bia.page;
    await expect(p.getByText("Confirme seu e-mail pelo link")).toBeVisible();

    const email = lastEmailTo(`bia${uid}@e2e.test`);
    expect(email?.subject).toMatch(/Confirme seu e-mail/);
    await p.goto(linkPathFromEmail(email!.text));
    await expect(p.getByText("E-mail confirmado com sucesso!")).toBeVisible();

    await p.goto("/catalog");
    await expect(p.locator(".catalog")).toBeVisible();
    await expect(p.getByText("Confirme seu e-mail pelo link")).toHaveCount(0);
  });

  test("a sessão fica em cookie httpOnly e é renovada automaticamente", async () => {
    const p = bia.page;
    const storage = await p.evaluate(() => JSON.stringify({ ...localStorage }) + document.cookie);
    expect(storage).not.toMatch(/token/i);

    const cookies = await p.context().cookies();
    const access = cookies.find((c) => c.name === "access_token");
    const refresh = cookies.find((c) => c.name === "refresh_token");
    expect(access?.httpOnly).toBe(true);
    expect(refresh?.httpOnly).toBe(true);
    expect(refresh?.path).toBe("/auth");

    // Simula o access token expirado: a aplicação renova pelo refresh token sem pedir login.
    await p.context().clearCookies({ name: "access_token" });
    await p.goto("/favorites");
    await expect(p).toHaveURL(/\/favorites$/);
    await expect(p.getByRole("link", { name: "Favoritos" })).toBeVisible();
    // A renovação pode terminar logo depois de a página aparecer.
    await expect.poll(async () => (await p.context().cookies()).some((c) => c.name === "access_token")).toBe(true);
  });

  test("instrutora cria curso em rascunho, invisível para a aluna", async () => {
    const p = ana.page;
    await p.goto("/instructor/courses/new");
    await p.fill("#title", courseTitle);
    await p.fill("#description", "Curso criado pelo teste de ponta a ponta");
    await p.fill("#durationHours", "4");
    await p.click('button[type="submit"]');
    await p.waitForURL(/\/instructor\/courses\/[^/]+\/edit/);
    courseId = p.url().split("/courses/")[1].split("/")[0];

    await p.goto("/instructor/courses");
    await expect(p.getByText(courseTitle)).toBeVisible();

    await bia.page.goto("/catalog");
    await expect(bia.page.locator(".catalog")).toBeVisible();
    await expect(bia.page.getByText(courseTitle)).toHaveCount(0);
    await bia.page.goto(`/course/${courseId}`);
    await expect(bia.page.getByText("Não foi possível carregar o curso")).toBeVisible();
  });

  test("instrutora monta o conteúdo: módulo, aula, quiz e questão", async () => {
    const p = ana.page;
    await p.goto(`/instructor/courses/${courseId}/content`);

    await p.getByRole("button", { name: "+ Novo Módulo" }).click();
    // Validação no navegador com as mesmas regras (e mensagens) da API.
    await p.locator(".form-card").getByRole("button", { name: "Criar" }).click();
    await expect(p.locator(".form-card .field-error")).toHaveText("Título é obrigatório");
    await p.locator('.form-card input[name="title"]').fill("Módulo 1");
    await p.locator(".form-card").getByRole("button", { name: "Criar" }).click();
    await expect(p.locator(".module-card").getByText("Módulo 1")).toBeVisible();

    await p.getByRole("button", { name: "+ Aula" }).click();
    await p.locator('.form-card input[name="title"]').fill("Aula 1");
    await p.locator('.form-card input[name="videoUrl"]').fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await p.locator(".form-card").getByRole("button", { name: "Criar" }).click();
    await expect(p.getByText("Aula criada com sucesso!")).toBeVisible();
    await expect(p.locator(".module-card").getByText("Aula 1")).toBeVisible();

    await p.getByRole("button", { name: "📝 Quiz" }).click();
    await p.locator('.form-card input[name="title"]').fill("Quiz do Módulo 1");
    await p.locator('.form-card input[name="passingScore"]').fill("0");
    await p.locator('.form-card input[name="maxAttempts"]').fill("5");
    await p.locator('.form-card input[name="shuffleOptions"]').check();
    await p.locator(".form-card").getByRole("button", { name: "Criar" }).click();
    await expect(p.getByText("Quiz criado com sucesso!")).toBeVisible();
    await expect(p.locator('.form-card input[name="passingScore"]')).toHaveValue("0");

    // Opção 3 em branco: a resposta "Opção 4 (D)" deve virar o índice 2 da lista final.
    await p.getByRole("button", { name: "+ Adicionar Questão" }).click();
    await p.locator('textarea[name="question"]').fill("Qual é a letra D?");
    await p.locator('input[name="option1"]').fill("A");
    await p.locator('input[name="option2"]').fill("B");
    await p.locator('input[name="option4"]').fill("D");
    await p.locator('select[name="correctAnswer"]').selectOption("3");
    await p.locator('textarea[name="explanation"]').fill("D é a quarta letra.");
    await p.locator(".form-card form").last().locator('button[type="submit"]').click();
    await expect(p.getByText("Questão criada com sucesso!")).toBeVisible();
    await expect(p.locator(".question-option-preview.correct").first()).toHaveText(/^C\. D/);
  });

  test("instrutora reordena módulos arrastando com o mouse", async () => {
    const p = ana.page;
    const extra = await apiAs<{ id: string }>(ana, "POST", "/modules", { title: "Módulo Extra", courseId, order: 1 });
    await p.goto(`/instructor/courses/${courseId}/content`);
    await expect(p.locator(".module-card h3")).toHaveText(["Módulo 1", "Módulo Extra"]);

    const handle = await p.getByRole("button", { name: "Reordenar Módulo Extra" }).boundingBox();
    const target = await p.locator(".module-card").first().boundingBox();
    await p.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2);
    await p.mouse.down();
    await p.mouse.move(handle!.x + handle!.width / 2, target!.y + 5, { steps: 15 });
    await p.mouse.up();
    await expect(p.locator(".module-card h3")).toHaveText(["Módulo Extra", "Módulo 1"]);

    await expect
      .poll(async () => (await apiAs<{ id: string }[]>(ana, "GET", `/modules/course/${courseId}`)).data[0].id)
      .toBe(extra.data.id);
    await apiAs(ana, "DELETE", `/modules/${extra.data.id}`);
  });

  test("instrutora publica o curso (sem opção de suspender)", async () => {
    const p = ana.page;
    await p.goto(`/instructor/courses/${courseId}/edit`);
    await expect(p.locator("#status")).toBeVisible();
    expect(await p.$$eval("#status option", (os) => os.map((o) => (o as HTMLOptionElement).value))).not.toContain(
      "SUSPENDED"
    );
    await p.selectOption("#status", "PUBLISHED");
    await p.click('button[type="submit"]');
    await p.waitForURL("**/instructor/courses");
    const course = await apiAs<{ status: string }>(ana, "GET", `/courses/${courseId}`);
    expect(course.data.status).toBe("PUBLISHED");
  });

  test("aluna se matricula, assiste, comenta, conclui, faz o quiz e baixa o certificado", async () => {
    const p = bia.page;
    await p.goto(`/course/${courseId}`);
    await p.getByRole("button", { name: "Matricular-se neste curso" }).click();
    await expect(p.getByText("Matriculado com sucesso!")).toBeVisible();
    await expect(p.locator(".video-player iframe")).toHaveAttribute("src", "https://www.youtube.com/embed/dQw4w9WgXcQ");

    await p.fill(".comment-form textarea", "Ótima aula!");
    await p.getByRole("button", { name: "Comentar" }).click();
    await expect(p.locator(".comment-item").getByText("Ótima aula!")).toBeVisible();

    await p.getByRole("button", { name: "Marcar como Concluída" }).click();
    await expect(p.getByRole("button", { name: "✓ Aula Concluída" })).toBeVisible();
    await expect(p.getByText("Certificado Disponível!")).toBeVisible();
    await expect(p.locator(".video-player iframe")).toBeVisible();

    await p.locator(".quiz-option", { hasText: "D" }).click();
    await p.getByRole("button", { name: "Enviar Respostas" }).click();
    await expect(p.getByText("Parabéns! Você passou!")).toBeVisible();

    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.getByRole("button", { name: "📥 Baixar Certificado" }).click(),
    ]);
    const file = await download.path();
    expect(fs.readFileSync(file!).subarray(0, 4).toString()).toBe("%PDF");

    const certs = await apiAs<{ verificationCode: string }[]>(bia, "GET", "/certificates/my");
    expect(certs.data).toHaveLength(1);
    verificationCode = certs.data[0].verificationCode;
    await expect(p.getByRole("link", { name: verificationCode })).toBeVisible();

    await p.goto(`/instructor/courses/${courseId}/content`);
    await p.waitForURL("**/catalog");
  });

  test("instrutora envia capa e material; só quem está matriculado baixa", async () => {
    const png = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082",
      "hex"
    );
    const p = ana.page;
    await p.goto(`/instructor/courses/${courseId}/edit`);
    await p.getByLabel("Enviar imagem").setInputFiles({ name: "capa.png", mimeType: "image/png", buffer: png });
    await expect(p.locator(".cover-preview")).toHaveAttribute("src", /\/files\/[a-z0-9]+$/);
    await p.click('button[type="submit"]');
    await p.waitForURL("**/instructor/courses");

    await p.goto(`/course/${courseId}`);
    await p.getByRole("button", { name: "Adicionar Material" }).click();
    await p.getByLabel("Escolher arquivo").setInputFiles({
      name: "Apostila.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
    });
    await expect(p.getByText("✓ Apostila.pdf")).toBeVisible();
    await expect(p.locator(".attachment-form input[type=text]").first()).toHaveValue("Apostila");
    await p.getByRole("button", { name: "Adicionar", exact: true }).click();
    await expect(p.locator(".attachment-item h5", { hasText: "Apostila" })).toBeVisible();

    const course = await apiAs<{ modules: { lessons: { id: string }[] }[] }>(ana, "GET", `/courses/${courseId}`);
    const lessonId = course.data.modules[0].lessons[0].id;
    const [material] = (await apiAs<{ fileUrl: string }[]>(ana, "GET", `/lessons/${lessonId}/attachments`)).data;

    // A aluna matriculada baixa o PDF; sem sessão, o arquivo é negado.
    const fetchFile = (credentials: RequestCredentials) =>
      bia.page.evaluate(
        async ({ url, credentials }) => {
          const res = await fetch(url, { credentials });
          return { status: res.status, start: (await res.text()).slice(0, 5) };
        },
        { url: material.fileUrl, credentials }
      );
    expect(await fetchFile("include")).toEqual({ status: 200, start: "%PDF-" });
    expect((await fetchFile("omit")).status).toBe(401);

    // A capa enviada aparece no catálogo (servida pela API para o frontend, em outra origem).
    await bia.page.goto("/catalog");
    const cover = bia.page.locator('img[src*="/files/"]').first();
    await expect(cover).toBeVisible();
    await expect.poll(() => cover.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  });

  test("aluna faz anotações e avalia o curso; instrutora vê a aluna na lista", async () => {
    const p = bia.page;
    await p.goto(`/course/${courseId}`);

    const notes = p.locator(".lesson-notes");
    await notes.getByRole("button", { name: "+ Nova Anotação" }).click();
    await notes.locator('textarea[name="note"]').fill("Revisar o módulo 1");
    await notes.getByRole("button", { name: "Salvar" }).click();
    await expect(notes.locator(".note-content")).toHaveText("Revisar o módulo 1");
    await notes.getByTitle("Editar").click();
    await notes.locator('textarea[name="note"]').fill("Revisar o módulo 1 e o quiz");
    await notes.getByRole("button", { name: "Atualizar" }).click();
    await expect(notes.locator(".note-content")).toHaveText("Revisar o módulo 1 e o quiz");
    await notes.getByTitle("Deletar").click();
    await expect(notes.locator(".note-item")).toHaveCount(0);

    const reviews = p.locator(".course-reviews");
    await reviews.getByRole("button", { name: "Avaliar Curso" }).click();
    await reviews.locator(".review-form .star").nth(3).click();
    await reviews.locator(".review-form textarea").fill("Muito bom");
    await reviews.getByRole("button", { name: "Enviar Avaliação" }).click();
    await expect(reviews.locator(".my-review")).toContainText("Muito bom");
    await expect(reviews.locator(".rating-text")).toHaveText("4.0 (1 avaliação)");

    // Ao editar, o formulário já vem com a avaliação salva (e o comentário pode ser apagado).
    await reviews.locator(".my-review").getByRole("button", { name: "Editar" }).click();
    await expect(reviews.locator(".review-form textarea")).toHaveValue("Muito bom");
    await expect(reviews.getByRole("button", { name: "Atualizar Avaliação" })).toBeEnabled();
    await reviews.locator(".review-form textarea").fill("");
    await reviews.locator(".review-form .star").nth(4).click();
    await reviews.getByRole("button", { name: "Atualizar Avaliação" }).click();
    await expect(reviews.locator(".rating-text")).toHaveText("5.0 (1 avaliação)");
    await expect(reviews.locator(".my-review p")).toHaveCount(0);

    const a = ana.page;
    await a.goto("/instructor/courses");
    const card = a.locator(".course-card", { hasText: courseTitle });
    await expect(card.locator(".status-badge")).toHaveText("Publicado");
    await card.getByRole("button", { name: "Alunos" }).click();
    await expect(a.locator(".course-students .muted")).toHaveText(courseTitle);
    await expect(a.locator(".students-table")).toContainText("Bia Aluna");
  });

  test("aluna encontra o curso no catálogo e na busca avançada e o favorita", async () => {
    const p = bia.page;
    await p.goto("/catalog");
    await p.getByLabel("Buscar cursos").fill(courseTitle);
    const card = p.locator(".course-card", { hasText: courseTitle });
    await expect(card).toHaveCount(1);
    await expect(card.locator(".badge-enrolled")).toHaveText("Matriculado");
    await card.getByRole("button", { name: "Adicionar curso aos favoritos" }).click();
    await expect(card.getByRole("button", { name: "Remover curso dos favoritos" })).toBeVisible();

    await p.getByRole("link", { name: "Favoritos" }).click();
    const favorite = p.locator(".course-card", { hasText: courseTitle });
    await expect(favorite.getByRole("link", { name: "Ver Curso" })).toBeVisible();
    await favorite.getByRole("button", { name: "Remover" }).click();
    await expect(p.getByText("Você ainda não tem cursos favoritados.")).toBeVisible();

    // O total vem da API (não só da página atual) e a nota média aparece no card.
    await p.getByRole("link", { name: "Busca" }).click();
    await p.getByLabel("Termo de busca").fill(courseTitle);
    await p.getByLabel("Avaliação Mínima").selectOption("4");
    await p.getByRole("button", { name: "Buscar" }).click();
    await expect(p.locator(".search-results-header h2")).toHaveText("Resultados da Busca (1)");
    const result = p.locator(".course-card", { hasText: courseTitle });
    await expect(result.locator(".rating-text-small")).toHaveText("5.0 (1 avaliação)");
  });

  test("falha ao baixar uma página mostra um aviso com o menu, em vez de tela em branco", async ({ browser }) => {
    // Contexto à parte: os erros provocados aqui não entram na checagem de console das outras sessões.
    const context = await browser.newContext();
    const page = await context.newPage();
    // Simula um deploy novo: o arquivo da página não existe mais (a recarga automática também falha).
    await page.route("**/src/pages/ForgotPassword.tsx*", (route) => route.abort());
    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { name: "Algo deu errado nesta tela" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Entrar" })).toBeVisible();

    await page.unroute("**/src/pages/ForgotPassword.tsx*");
    await page.getByRole("button", { name: "Recarregar a página" }).click();
    await expect(page.getByRole("heading", { name: "Esqueci minha senha" })).toBeVisible();
    await context.close();
  });

  test("qualquer pessoa verifica o certificado pelo código, sem login", async ({ browser }) => {
    const visitor = await newSession(browser, "visitante");
    await visitor.page.goto(`/certificates/verify/${verificationCode}`);
    await expect(visitor.page.getByText("✓ Certificado autêntico")).toBeVisible();
    await expect(visitor.page.getByText("Bia Aluna")).toBeVisible();
    await expect(visitor.page.getByText(courseTitle)).toBeVisible();

    await visitor.page.goto("/certificates/verify");
    await visitor.page.fill("#code", "AAAA-BBBB-CCCC");
    await visitor.page.getByRole("button", { name: "Verificar" }).click();
    await expect(visitor.page.getByRole("alert")).toContainText("Certificado não encontrado");
  });

  test("configurações do quiz salvas pelo editor", async () => {
    const course = await apiAs<{ modules: { id: string }[] }>(ana, "GET", `/courses/${courseId}`);
    const quiz = await apiAs<{ maxAttempts: number; shuffleOptions: boolean; questions: { explanation: string }[] }>(
      ana,
      "GET",
      `/quizzes/module/${course.data.modules[0].id}`
    );
    expect(quiz.data).toMatchObject({ maxAttempts: 5, shuffleOptions: true });
    expect(quiz.data.questions[0].explanation).toBe("D é a quarta letra.");
  });

  test("quiz obrigatório: feedback sem gabarito, nova tentativa e certificado após aprovação", async () => {
    // Curso preparado pela API: exige quizzes, nota mínima 100% e 2 tentativas.
    const c = await apiAs<{ id: string }>(ana, "POST", "/courses", { title: `Curso com Quiz ${uid}`, requireQuizzesForCertificate: true });
    const m = await apiAs<{ id: string }>(ana, "POST", "/modules", { title: "Único", courseId: c.data.id });
    const l = await apiAs<{ id: string }>(ana, "POST", "/lessons", { title: "Aula única", moduleId: m.data.id });
    const q = await apiAs<{ id: string }>(ana, "POST", "/quizzes", { moduleId: m.data.id, title: "Prova", passingScore: 100, maxAttempts: 2 });
    await apiAs(ana, "POST", "/quizzes/questions", {
      quizId: q.data.id, question: "Capital do Brasil?", options: ["Rio", "Brasília"], correctAnswer: 1, explanation: "Desde 1960.",
    });
    await apiAs(ana, "PUT", `/courses/${c.data.id}`, { status: "PUBLISHED" });

    const p = bia.page;
    await apiAs(bia, "POST", "/enrollments", { courseId: c.data.id });
    await p.goto(`/course/${c.data.id}`);
    await p.getByRole("button", { name: "Marcar como Concluída" }).click();
    await expect(p.getByText("Aulas concluídas!")).toBeVisible();
    await expect(p.locator(".certificate-section")).toContainText("Prova");

    await p.locator(".quiz-option", { hasText: "Rio" }).click();
    await p.getByRole("button", { name: "Enviar Respostas" }).click();
    await expect(p.getByText("Você não atingiu a nota mínima")).toBeVisible();
    await expect(p.locator(".quiz-feedback li.incorrect")).toBeVisible();
    await expect(p.getByText("Resposta correta:")).toHaveCount(0);
    await expect(p.getByText("Desde 1960.")).toHaveCount(0);

    await p.getByRole("button", { name: "Tentar Novamente (1 restante)" }).click();
    await p.locator(".quiz-option", { hasText: "Brasília" }).click();
    await p.getByRole("button", { name: "Enviar Respostas" }).click();
    await expect(p.getByText("Parabéns! Você passou!")).toBeVisible();
    await expect(p.getByText("Desde 1960.")).toBeVisible();
    await expect(p.getByText("Certificado Disponível!")).toBeVisible();
  });

  test("vídeo: retoma de onde parou e conclui a aula ao assistir 90%", async () => {
    const c = await apiAs<{ id: string }>(ana, "POST", "/courses", { title: `Curso com Vídeo ${uid}` });
    const m = await apiAs<{ id: string }>(ana, "POST", "/modules", { title: "Único", courseId: c.data.id });
    await apiAs(ana, "POST", "/lessons", { title: "Aula em vídeo", moduleId: m.data.id, videoUrl: "https://youtu.be/dQw4w9WgXcQ" });
    await apiAs(ana, "PUT", `/courses/${c.data.id}`, { status: "PUBLISHED" });

    const p = bia.page;
    await apiAs(bia, "POST", "/enrollments", { courseId: c.data.id });
    await p.goto(`/course/${c.data.id}`);
    await expect(p.locator(".video-player iframe")).toBeVisible();
    expect(await p.evaluate(() => (window as unknown as { __fakeYT: { start: number } }).__fakeYT.start)).toBe(0);

    // Assiste até ~8s e pausa: a pausa envia a posição.
    await p.evaluate(() => (window as unknown as { __fakeYT: { play(): void } }).__fakeYT.play());
    await expect
      .poll(() => p.evaluate(() => (window as unknown as { __fakeYT: { time(): number } }).__fakeYT.time()))
      .toBeGreaterThanOrEqual(8);
    const saved = p.waitForResponse((res) => res.url().endsWith("/progress/video") && res.ok());
    await p.evaluate(() => (window as unknown as { __fakeYT: { pause(): void } }).__fakeYT.pause());
    await saved;

    // Ao voltar, o player começa de onde parou.
    await p.reload();
    await expect(p.locator(".video-player iframe")).toBeVisible();
    expect(await p.evaluate(() => (window as unknown as { __fakeYT: { start: number } }).__fakeYT.start)).toBeGreaterThanOrEqual(8);
    await expect(p.getByRole("button", { name: "Marcar como Concluída" })).toBeVisible();

    // Assiste até o fim: a aula é concluída sozinha e o certificado sai.
    await p.evaluate(() => (window as unknown as { __fakeYT: { play(): void } }).__fakeYT.play());
    await expect(p.getByText("Aula concluída: você assistiu ao vídeo.")).toBeVisible({ timeout: 20_000 });
    await expect(p.getByRole("button", { name: "✓ Aula Concluída" })).toBeVisible();
    await expect(p.getByText("Certificado Disponível!")).toBeVisible();
  });

  test("outro instrutor precisa se matricular no curso alheio", async () => {
    const p = caio.page;
    await p.goto("/catalog");
    const card = p.locator(".course-card", { hasText: courseTitle });
    await expect(card.getByRole("button", { name: "Matricular-se" })).toBeVisible();
    await p.goto(`/course/${courseId}`);
    await expect(p.getByRole("button", { name: "Matricular-se neste curso" })).toBeVisible();
  });

  test("trilha em rascunho combina cursos de instrutores diferentes e é reordenada", async () => {
    const p = caio.page;
    const own = await apiAs<{ id: string }>(caio, "POST", "/courses", { title: `Curso do Caio ${uid}` });
    await apiAs(caio, "PUT", `/courses/${own.data.id}`, { status: "PUBLISHED" });

    await p.goto("/instructor/learning-paths/new");
    // Validação no navegador com as mesmas regras (e mensagens) da API.
    await p.click('button[type="submit"]');
    await expect(p.locator(".field-error")).toHaveText("Título é obrigatório");
    await p.fill('input[placeholder="Ex: Desenvolvimento Web Completo"]', `Trilha ${uid}`);
    await p.click('button[type="submit"]');
    await p.waitForURL("**/instructor/learning-paths");
    await expect(p.getByText(`Trilha ${uid}`)).toBeVisible();

    await p.locator('a[href^="/instructor/learning-paths/"][href$="/courses"]').first().click();
    await p.waitForURL(/learning-paths\/[^/]+\/courses/);
    const select = p.locator(".add-course-form select");

    await p.getByRole("button", { name: "+ Adicionar Curso" }).click();
    await expect(p.locator("select optgroup")).toHaveCount(2);
    await select.selectOption({ label: `${courseTitle} — Ana Instrutora` });
    await p.getByRole("button", { name: "Adicionar" }).click();
    await expect(p.locator(".courses-section").getByText(courseTitle)).toBeVisible();

    await p.getByRole("button", { name: "+ Adicionar Curso" }).click();
    await select.selectOption({ label: `Curso do Caio ${uid}` });
    await p.getByRole("button", { name: "Adicionar" }).click();
    await expect(p.locator(".courses-section").getByText(`Curso do Caio ${uid}`)).toBeVisible();

    // Reordenação pelo teclado: com a alça em foco, a seta desce o curso uma posição e o foco continua nela.
    // A janela baixa deixa o destino na metade de baixo da tela (o caso que falhou no CI com o sensor do dnd-kit).
    const announcer = p.locator("[data-sortable-announcer]");
    await p.setViewportSize({ width: 1280, height: 480 });
    const handle = p.getByRole("button", { name: `Reordenar ${courseTitle}` });
    await handle.focus();
    await p.keyboard.press("ArrowDown");
    await expect(announcer).toHaveText(`"${courseTitle}" movido para a posição 2 de 2.`);
    await expect(handle).toBeFocused();
    await p.keyboard.press("ArrowDown");
    await expect(announcer).toHaveText(`"${courseTitle}" já está na última posição.`);
    await expect(p.locator(".course-item h4").first()).toHaveText(`Curso do Caio ${uid}`);
    await p.setViewportSize({ width: 1280, height: 720 });
    pathId = p.url().split("/learning-paths/")[1].split("/")[0];
    await expect
      .poll(async () => {
        const lp = await apiAs<{ courses: { course: { title: string } }[] }>(caio, "GET", `/learning-paths/${pathId}`);
        return lp.data.courses[0].course.title;
      })
      .toBe(`Curso do Caio ${uid}`);
  });

  test("trilha publicada: aluna se matricula e a encontra em Minhas Trilhas", async () => {
    const p = caio.page;
    await p.goto("/instructor/learning-paths");
    await p.locator(".learning-path-item", { hasText: `Trilha ${uid}` }).getByRole("link", { name: "Editar" }).click();
    // O formulário de edição começa com os dados salvos.
    await expect(p.locator("#title")).toHaveValue(`Trilha ${uid}`);
    await p.locator("#estimatedHours").fill("12");
    await p.locator("#status").selectOption("PUBLISHED");
    await p.getByRole("button", { name: "Atualizar" }).click();
    await p.waitForURL("**/instructor/learning-paths");
    const item = p.locator(".learning-path-item", { hasText: `Trilha ${uid}` });
    await expect(item.locator(".status-badge")).toHaveText("Publicado");
    await expect(item).toContainText("12h");

    const b = bia.page;
    await b.goto(`/learning-paths/${pathId}`);
    await b.getByRole("button", { name: "Matricular-se na Trilha" }).click();
    await expect(b.locator(".progress-section")).toBeVisible();
    await expect(b.getByRole("button", { name: "Matricular-se na Trilha" })).toHaveCount(0);
    await expect(b.locator(".path-header-meta")).toContainText("1 aluno");

    await b.goto("/learning-paths");
    await b.getByRole("button", { name: "Minhas Trilhas" }).click();
    await b.locator(".learning-path-card", { hasText: `Trilha ${uid}` }).click();
    await b.waitForURL(`**/learning-paths/${pathId}`);
    await expect(b.locator(".path-header-content h1")).toHaveText(`Trilha ${uid}`);
  });

  test("mensagens chegam em tempo real", async () => {
    const anaMe = await apiAs<{ user: { id: string } }>(ana, "GET", "/auth/me");
    await apiAs(bia, "POST", "/messages", { receiverId: anaMe.data.user.id, content: "Olá, professora!" });

    await ana.page.goto("/messages");
    await ana.page.locator(".conversations-sidebar").getByText("Bia Aluna").click();
    await expect(ana.page.locator(".messages-list").getByText("Olá, professora!")).toBeVisible();

    await bia.page.goto("/messages");
    await bia.page.locator(".conversations-sidebar").getByText("Ana Instrutora").click();
    await bia.page.waitForTimeout(800); // aguarda o socket conectar
    // Contador do sino da Ana antes da mensagem (notificações chegam pelo socket, sem polling).
    const badge = ana.page.locator(".notification-badge");
    const unreadBefore = Number((await badge.count()) ? await badge.innerText() : 0);

    await bia.page.fill('input[placeholder="Digite sua mensagem..."]', `Tempo real ${uid}`);
    const typing = ana.page.getByText("Bia Aluna está digitando...");
    await expect(typing).toBeVisible();
    await bia.page.getByRole("button", { name: "Enviar" }).click();
    await expect(ana.page.locator(".messages-list").getByText(`Tempo real ${uid}`)).toBeVisible();
    await expect(bia.page.locator(".messages-list").getByText(`Tempo real ${uid}`)).toBeVisible();
    await expect(bia.page.locator('input[placeholder="Digite sua mensagem..."]')).toHaveValue("");
    await expect(typing).toHaveCount(0);
    // A Ana está com a conversa aberta: o ✓✓ de lida aparece para a Bia na hora.
    await expect(
      bia.page.locator(".message-item.own", { hasText: `Tempo real ${uid}` }).locator(".read-indicator")
    ).toBeVisible();
    // Com a conversa aberta, a mensagem já conta como lida.
    await expect(ana.page.locator(".conversation-item", { hasText: "Bia Aluna" }).locator(".unread-badge")).toHaveCount(0);
    // O sino exibe "9+" a partir de 10 não lidas.
    await expect(badge).toHaveText(badgeText(unreadBefore + 1));
  });

  test("busca de usuário no chat consulta o servidor", async () => {
    const p = bia.page;
    await p.getByTitle("Nova conversa").click();
    await p.fill('input[placeholder="Buscar usuário..."]', "Caio");
    await expect(p.locator(".user-list")).toContainText("Caio Instrutor");
    // Só aparecem usuários que casam com a busca (numa nova tentativa do CI, o banco já tem o Caio anterior).
    // A lista começa com todos os usuários: espera a resposta da busca filtrar.
    await expect
      .poll(async () => {
        const found = await p.locator(".user-list .user-item").allInnerTexts();
        return found.length > 0 && found.every((text) => text.includes("Caio"));
      })
      .toBe(true);
    await p.fill('input[placeholder="Buscar usuário..."]', "inexistente-xyz");
    await expect(p.getByText("Nenhum usuário encontrado")).toBeVisible();
  });

  test("o \"digitando...\" some sozinho quando a outra pessoa sai no meio", async () => {
    await ana.page.goto("/messages");
    await ana.page.locator(".conversations-sidebar").getByText("Bia Aluna").click();
    await bia.page.goto("/messages");
    await bia.page.locator(".conversations-sidebar").getByText("Ana Instrutora").click();
    await bia.page.waitForTimeout(800); // aguarda o socket conectar

    await bia.page.fill('input[placeholder="Digite sua mensagem..."]', "escrevendo...");
    const typing = ana.page.getByText("Bia Aluna está digitando...");
    await expect(typing).toBeVisible();
    // Fechar a página não dá tempo de avisar que parou de digitar.
    await bia.page.goto("about:blank");
    await expect(typing).toHaveCount(0, { timeout: 8000 });
    await bia.page.goto("/messages"); // os próximos testes usam a página da Bia para chamar a API
  });

  test("chat carrega as mensagens anteriores sem perder o lugar", async () => {
    const biaMe = await apiAs<{ user: { id: string } }>(bia, "GET", "/auth/me");
    // 55 mensagens: as 50 mais recentes abrem a conversa; as 5 primeiras ficam para "anteriores".
    await caio.page.evaluate(
      async ({ apiUrl, receiverId, uid }) => {
        for (let i = 0; i < 55; i++) {
          await fetch(`${apiUrl}/messages`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
            body: JSON.stringify({ receiverId, content: `Histórico ${uid} #${i}` }),
          });
        }
      },
      { apiUrl: API_URL, receiverId: biaMe.data.user.id, uid }
    );

    const p = bia.page;
    await p.goto("/messages");
    await p.locator(".conversations-sidebar").getByText("Caio Instrutor").click();
    const list = p.locator(".messages-list");
    await expect(list.getByText(`Histórico ${uid} #54`, { exact: true })).toBeVisible();
    await expect(list.getByText(`Histórico ${uid} #4`, { exact: true })).toHaveCount(0);

    await p.getByRole("button", { name: "Carregar mensagens anteriores" }).click();
    await expect(list.getByText(`Histórico ${uid} #0`, { exact: true })).toBeAttached();
    await expect(p.getByRole("button", { name: "Carregar mensagens anteriores" })).toHaveCount(0);
    // Continua mostrando o trecho que estava na tela (não pula para o topo).
    expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test("notificações chegam na página aberta e o sino acompanha as leituras", async () => {
    const a = ana.page;
    const anaMe = await apiAs<{ user: { id: string } }>(ana, "GET", "/auth/me");
    const summary = () =>
      apiAs<{ unreadCount: number; pagination: { total: number } }>(ana, "GET", "/notifications?limit=1");
    const unreadBefore = (await summary()).data.unreadCount;
    const badge = a.locator(".notification-badge");

    await a.goto("/notifications");
    await a.waitForTimeout(800); // aguarda o socket conectar
    await apiAs(bia, "POST", "/messages", { receiverId: anaMe.data.user.id, content: `Aviso ${uid}` });
    const first = a.locator(".notification-card").first();
    await expect(first).toContainText("Bia Aluna enviou uma mensagem para você.");
    await expect(first).toHaveClass(/unread/);
    await expect(badge).toHaveText(badgeText(unreadBefore + 1));

    // Ler na página atualiza o sino na hora (as duas listas vêm do mesmo cache).
    await first.getByRole("button", { name: "Marcar como lida" }).click();
    await expect(first).not.toHaveClass(/unread/);
    await expect(badge).toHaveCount(unreadBefore > 0 ? 1 : 0);
    if (unreadBefore > 0) await expect(badge).toHaveText(badgeText(unreadBefore));

    await a.getByRole("button", { name: /Marcar todas como lidas/ }).click();
    await expect(badge).toHaveCount(0);
    await expect(a.locator(".notification-card.unread")).toHaveCount(0);

    const totalBefore = (await summary()).data.pagination.total;
    await first.getByRole("button", { name: "Deletar notificação" }).click();
    await expect.poll(async () => (await summary()).data.pagination.total).toBe(totalBefore - 1);
  });

  test("painéis e administração: matrículas do dia, categoria nova e logs de trilha", async () => {
    // O gráfico do instrutor termina no dia de hoje (a data vem sem hora e não pode voltar um dia pelo fuso).
    const today = new Date();
    const todayLabel = `${String(today.getDate()).padStart(2, "0")}/${String(today.getMonth() + 1).padStart(2, "0")}`;
    const a = ana.page;
    await a.goto("/instructor/dashboard");
    const lastBar = a.locator(".chart-bar-container").last();
    await expect(lastBar.locator(".chart-label")).toHaveText(todayLabel);
    await expect(lastBar.locator(".chart-value")).toBeVisible();
    await expect(a.locator(".dashboard-section", { hasText: "Matrículas Recentes" })).toContainText("Bia Aluna");

    const p = admin.page;
    await p.goto("/admin/dashboard");
    await expect(p.locator(".stat-card", { hasText: "Usuários" }).locator(".stat-number")).toHaveText(/\d+/);

    const categoryName = `Categoria ${uid}`;
    await p.goto("/admin/categories");
    await p.getByRole("button", { name: "+ Nova Categoria" }).click();
    await p.getByRole("button", { name: "Criar Categoria" }).click();
    await expect(p.locator(".field-error")).toHaveText("Nome é obrigatório");
    await p.fill("#categoryName", categoryName);
    await p.getByRole("button", { name: "Criar Categoria" }).click();
    await expect(p.getByText("Categoria criada com sucesso!")).toBeVisible();
    await expect(p.locator(".data-table")).toContainText(categoryName);
    // A categoria nova já aparece no filtro do catálogo (o cache de categorias foi atualizado).
    await p.getByRole("link", { name: "Catálogo" }).click();
    await expect(p.getByLabel("Categoria").locator("option", { hasText: categoryName })).toHaveCount(1);

    await p.goto("/admin/activity-logs");
    await p.getByLabel("Ação:").selectOption({ label: "Trilha criada" });
    await expect(p.locator(".data-table tbody tr").first().locator(".badge")).toHaveText("Trilha criada");
    await expect(p.locator(".data-table tbody tr").first().locator(".badge-secondary")).toHaveText("Trilha");
  });

  test("admin transfere o conteúdo, exclui a autora e a sessão dela é encerrada", async () => {
    const p = admin.page;
    await p.goto("/admin/users");
    const selfRow = p.locator("tr", { hasText: "(você)" });
    await expect(selfRow.getByRole("button", { name: "Editar Papel" })).toHaveCount(0);

    const anaRow = p.locator("tr", { hasText: `ana${uid}@e2e.test` });
    await expect(anaRow.getByRole("button", { name: "Deletar" })).toBeDisabled();
    await anaRow.getByRole("button", { name: "Transferir Conteúdo" }).click();
    await anaRow.locator("select").selectOption({ label: "Caio Instrutor (Instrutor)" });
    await anaRow.getByRole("button", { name: "Transferir" }).click();
    await expect(p.getByText(/\d+ curso\(s\) e 0 trilha\(s\) transferidos\./)).toBeVisible();

    await anaRow.getByRole("button", { name: "Deletar" }).click();
    await expect(p.getByText("Usuário deletado com sucesso!")).toBeVisible();
    await expect(p.locator("tr", { hasText: `ana${uid}@e2e.test` })).toHaveCount(0);

    // A sessão dela recebe 401: os erros de rede esperados dessa sessão não contam como problema.
    const before = runtimeProblems.length;
    await ana.page.goto("/catalog");
    await ana.page.waitForURL("**/login");
    runtimeProblems.splice(before);
  });

  test("papel atualizado aparece sem novo login", async () => {
    const caioMe = await apiAs<{ user: { id: string } }>(caio, "GET", "/auth/me");
    const res = await apiAs(admin, "PUT", `/admin/users/${caioMe.data.user.id}/role`, { role: "ADMIN" });
    expect(res.status).toBe(200);
    await caio.page.goto("/catalog");
    await expect(caio.page.getByRole("link", { name: "Usuários" })).toBeVisible();
  });

  test("logout encerra a sessão e a senha pode ser recuperada por e-mail", async () => {
    const p = bia.page;
    await p.getByRole("button", { name: "Sair" }).click();
    await p.waitForURL("**/login");
    expect((await apiAs(bia, "GET", "/auth/me")).status).toBe(401);
    await p.goto("/catalog");
    await p.waitForURL("**/login");

    await p.getByRole("link", { name: "Esqueci minha senha" }).click();
    // A tela de login também tem #email: espera a navegação terminar antes de preencher.
    await expect(p.getByRole("heading", { name: "Esqueci minha senha" })).toBeVisible();
    await p.fill("#email", `bia${uid}@e2e.test`);
    await p.getByRole("button", { name: "Enviar link" }).click();
    await expect(p.getByText("Se o e-mail estiver cadastrado")).toBeVisible();

    const email = lastEmailTo(`bia${uid}@e2e.test`);
    expect(email?.subject).toMatch(/Redefinição de senha/);
    await p.goto(linkPathFromEmail(email!.text));
    await expect(p.getByRole("heading", { name: "Criar nova senha" })).toBeVisible();
    await p.fill("#password", "novaSenha9");
    await p.fill("#confirmation", "novaSenha9");
    await p.getByRole("button", { name: "Redefinir senha" }).click();
    await expect(p.getByText("Senha redefinida com sucesso.")).toBeVisible();

    await login(bia, `bia${uid}@e2e.test`, "novaSenha9");
    await expect(p.getByRole("link", { name: "Favoritos" })).toBeVisible();
  });

  test("preferências de notificação por e-mail ficam salvas", async () => {
    const p = bia.page;
    await p.goto("/profile");
    const progress = p.getByRole("checkbox", { name: /Progresso/ });
    const messages = p.getByRole("checkbox", { name: /Mensagens diretas/ });
    await expect(progress).not.toBeChecked();
    await expect(messages).toBeChecked();

    // O cache avisa a tela logo após o clique (não no mesmo instante): clica e espera o novo estado.
    await progress.click();
    await expect(progress).toBeChecked();
    await expect(p.getByText("Preferência salva.")).toBeVisible();
    await messages.click();
    await expect(messages).not.toBeChecked();
    await expect(messages).toBeEnabled();

    await p.reload();
    await expect(p.getByRole("checkbox", { name: /Progresso/ })).toBeChecked();
    await expect(p.getByRole("checkbox", { name: /Mensagens diretas/ })).not.toBeChecked();
  });

  test("perfil: troca de senha valida os campos e mantém a sessão", async () => {
    const p = bia.page;
    await p.goto("/profile");
    const submit = p.getByRole("button", { name: "Alterar Senha" });
    await submit.click();
    await expect(p.getByText("Senha atual é obrigatória")).toBeVisible();
    await expect(p.getByText("A nova senha deve ter pelo menos 6 caracteres")).toBeVisible();

    await p.fill("#currentPassword", "senhaErrada1");
    await p.fill("#newPassword", "outraSenha1");
    await p.fill("#confirmPassword", "outraSenha2");
    await submit.click();
    await expect(p.getByText("As senhas não coincidem")).toBeVisible();

    await p.fill("#confirmPassword", "outraSenha1");
    await submit.click();
    await expect(p.getByText("Senha atual incorreta")).toBeVisible();

    await p.fill("#currentPassword", "novaSenha9");
    await submit.click();
    await expect(p.getByText("Senha alterada com sucesso. As outras sessões foram encerradas.")).toBeVisible();
    await expect(p.locator("#currentPassword")).toHaveValue("");
    await p.reload();
    await expect(p.getByRole("heading", { name: "Meu Perfil" })).toBeVisible();
  });

  test("nenhum erro de console ou resposta 5xx durante a navegação", () => {
    expect(runtimeProblems).toEqual([]);
  });
});
