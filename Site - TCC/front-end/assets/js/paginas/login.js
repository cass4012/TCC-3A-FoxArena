const form = document.querySelector("form");

// Retorna a página inicial de cada tipo de usuário
function obterPaginaInicial(tipo) {
  if (tipo === "ADMIN") {
    return "dashboard-admin.html";
  }

  // CLIENTE (e qualquer outro tipo por enquanto)
  return "index.html";
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  const email = document.querySelector("#email").value;
  const senha = document.querySelector("#senha").value;

  const usuario = { email: email, senha: senha };

  try {
    const resposta = await fetch("http://localhost:3000/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(usuario),
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      alert(dados.mensagem);
      return;
    }

    localStorage.setItem("usuario", JSON.stringify(dados.usuario));

    alert("Login Feito!");

    window.location.href = obterPaginaInicial(dados.usuario.tipo);
  } catch (erro) {
    console.log(erro);
    alert("Erro ao conectar com o servidor");
  }
});