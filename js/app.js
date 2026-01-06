// Aplicação principal - Gerenciamento de navegação e inicialização

const App = {
    currentPage: 'pdv',

    // Inicializar aplicação
    async init() {
        console.log('🚀 Iniciando Sistema PDV...');
        
        this.setupNavigation();
        this.setupModals();
        await this.loadCurrentPage();
        
        console.log('✅ Sistema PDV iniciado com sucesso!');
    },

    // Configurar navegação
    setupNavigation() {
        const menuItems = document.querySelectorAll('.sidebar-menu li');
        
        menuItems.forEach(item => {
            item.addEventListener('click', async () => {
                const page = item.dataset.page;
                
                if (page === this.currentPage) return;
                
                // Atualizar menu ativo
                menuItems.forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                
                // Trocar página
                this.currentPage = page;
                await this.loadCurrentPage();
            });
        });
    },

    // Carregar página atual
    async loadCurrentPage() {
        // Esconder todas as páginas
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        
        // Mostrar página atual
        const currentPageEl = document.getElementById(`${this.currentPage}-page`);
        if (currentPageEl) {
            currentPageEl.classList.add('active');
        }

        // Inicializar módulo da página
        switch (this.currentPage) {
            case 'pdv':
                await PDV.init();
                break;
            case 'produtos':
                await Produtos.init();
                break;
            case 'estoque':
                await Estoque.init();
                break;
            case 'vendas':
                await Vendas.init();
                break;
        }
    },

    // Configurar modais
    setupModals() {
        // Fechar modal ao clicar no X ou no botão cancelar
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // Fechar modal ao clicar fora
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });

        // Prevenir fechamento ao clicar dentro do conteúdo
        document.querySelectorAll('.modal-content').forEach(content => {
            content.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        });
    }
};

// Inicializar quando o DOM estiver pronto
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

// Exportar para debug no console
window.App = App;
window.PDV = PDV;
window.Produtos = Produtos;
window.Estoque = Estoque;
window.Vendas = Vendas;
