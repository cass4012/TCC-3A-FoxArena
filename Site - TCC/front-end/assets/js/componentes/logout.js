function configurarLogout() {
  const btnSair = document.querySelector('#btn-sair');

  btnSair.addEventListener('click', (evento) => {
      evento.preventDefault();

      const confirmar = confirm('Deseja realmente sair da sua conta?');

      if (confirmar) {
          localStorage.removeItem('usuario');
          window.location.href = 'login.html';
      }
  });
}

document.addEventListener('DOMContentLoaded', configurarLogout);