// Módulo PDV - Tela de Vendas

const PDV = {
    carrinho: [],
    produtos: [],
    filtroAtual: 'todos',

    // Inicializar PDV
    async init() {
        await this.carregarProdutos();
        this.setupEventListeners();
    },

    // Carregar produtos da API
    async carregarProdutos() {
        try {
            Utils.showLoading();
            const response = await API.produtos.list();
            this.produtos = response.data || [];
            this.renderProdutos();
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            Utils.showToast('Erro ao carregar produtos', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Renderizar produtos
    renderProdutos(filtro = this.filtroAtual, searchTerm = '') {
        const grid = document.getElementById('produtos-grid');
        
        let produtosFiltrados = this.produtos.filter(p => {
            const matchCategoria = filtro === 'todos' || p.categoria === filtro;
            const matchSearch = searchTerm === '' || 
                p.nome.toLowerCase().includes(searchTerm.toLowerCase());
            return matchCategoria && matchSearch && p.ativo;
        });

        if (produtosFiltrados.length === 0) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light); padding: 40px;">Nenhum produto encontrado</p>';
            return;
        }

        grid.innerHTML = produtosFiltrados.map(p => {
            const icon = p.categoria === 'bebida' ? 'fa-wine-bottle' : 'fa-utensils';
            const estoqueClass = p.estoque_atual === 0 ? 'esgotado' : 
                (p.estoque_atual <= p.estoque_minimo ? 'baixo' : '');
            const estoqueText = p.estoque_atual === 0 ? 'Esgotado' : 
                `Estoque: ${p.estoque_atual} ${p.unidade}`;

            return `
                <div class="produto-card ${p.categoria} ${p.estoque_atual === 0 ? 'inativo' : ''}" 
                     data-id="${p.id}" 
                     onclick="PDV.adicionarAoCarrinho('${p.id}')">
                    <div class="icon">
                        <i class="fas ${icon}"></i>
                    </div>
                    <h4>${Utils.escapeHtml(p.nome)}</h4>
                    <div class="preco">${Utils.formatMoney(p.preco)}</div>
                    <div class="estoque ${estoqueClass}">${estoqueText}</div>
                </div>
            `;
        }).join('');
    },

    // Adicionar produto ao carrinho
    adicionarAoCarrinho(produtoId) {
        const produto = this.produtos.find(p => p.id === produtoId);
        
        if (!produto || !produto.ativo || produto.estoque_atual === 0) {
            Utils.showToast('Produto indisponível', 'error');
            return;
        }

        const itemExistente = this.carrinho.find(item => item.produto.id === produtoId);
        
        if (itemExistente) {
            if (itemExistente.quantidade >= produto.estoque_atual) {
                Utils.showToast('Estoque insuficiente', 'warning');
                return;
            }
            itemExistente.quantidade++;
        } else {
            this.carrinho.push({
                produto: produto,
                quantidade: 1
            });
        }

        this.renderCarrinho();
        Utils.showToast(`${produto.nome} adicionado ao carrinho`, 'success');
    },

    // Remover produto do carrinho
    removerDoCarrinho(produtoId) {
        this.carrinho = this.carrinho.filter(item => item.produto.id !== produtoId);
        this.renderCarrinho();
    },

    // Alterar quantidade no carrinho
    alterarQuantidade(produtoId, delta) {
        const item = this.carrinho.find(item => item.produto.id === produtoId);
        
        if (!item) return;

        const novaQuantidade = item.quantidade + delta;

        if (novaQuantidade <= 0) {
            this.removerDoCarrinho(produtoId);
            return;
        }

        if (novaQuantidade > item.produto.estoque_atual) {
            Utils.showToast('Estoque insuficiente', 'warning');
            return;
        }

        item.quantidade = novaQuantidade;
        this.renderCarrinho();
    },

    // Renderizar carrinho
    renderCarrinho() {
        const container = document.getElementById('carrinho-itens');
        
        if (this.carrinho.length === 0) {
            container.innerHTML = `
                <div class="carrinho-vazio">
                    <i class="fas fa-shopping-basket"></i>
                    <p>Carrinho vazio</p>
                </div>
            `;
            this.atualizarTotais();
            return;
        }

        container.innerHTML = this.carrinho.map(item => `
            <div class="carrinho-item">
                <div class="item-info">
                    <h4>${Utils.escapeHtml(item.produto.nome)}</h4>
                    <div class="preco">${Utils.formatMoney(item.produto.preco)} × ${item.quantidade}</div>
                </div>
                <div class="item-controls">
                    <button class="qty-btn" onclick="PDV.alterarQuantidade('${item.produto.id}', -1)">
                        <i class="fas fa-minus"></i>
                    </button>
                    <div class="qty-display">${item.quantidade}</div>
                    <button class="qty-btn" onclick="PDV.alterarQuantidade('${item.produto.id}', 1)">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="qty-btn remove" onclick="PDV.removerDoCarrinho('${item.produto.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div class="item-total">${Utils.formatMoney(item.produto.preco * item.quantidade)}</div>
            </div>
        `).join('');

        this.atualizarTotais();
    },

    // Atualizar totais
    atualizarTotais() {
        const total = this.carrinho.reduce((sum, item) => 
            sum + (item.produto.preco * item.quantidade), 0);
        
        document.getElementById('subtotal').textContent = Utils.formatMoney(total);
        document.getElementById('total').textContent = Utils.formatMoney(total);
    },

    // Limpar carrinho
    limparCarrinho() {
        if (this.carrinho.length === 0) return;
        
        if (Utils.confirm('Deseja limpar o carrinho?')) {
            this.carrinho = [];
            this.renderCarrinho();
            document.getElementById('observacoes').value = '';
            Utils.showToast('Carrinho limpo', 'info');
        }
    },

    // Finalizar venda
    async finalizarVenda() {
        if (this.carrinho.length === 0) {
            Utils.showToast('Carrinho vazio', 'warning');
            return;
        }

        const formaPagamento = document.getElementById('forma-pagamento').value;
        const observacoes = document.getElementById('observacoes').value;
        const total = this.carrinho.reduce((sum, item) => 
            sum + (item.produto.preco * item.quantidade), 0);

        const venda = {
            data_venda: new Date().toISOString(),
            total: total,
            forma_pagamento: formaPagamento,
            itens: JSON.stringify(this.carrinho.map(item => ({
                produto_id: item.produto.id,
                produto_nome: item.produto.nome,
                quantidade: item.quantidade,
                preco_unitario: item.produto.preco,
                subtotal: item.produto.preco * item.quantidade
            }))),
            observacoes: observacoes
        };

        try {
            Utils.showLoading();

            // Criar venda
            await API.vendas.create(venda);

            // Atualizar estoque de cada produto
            for (const item of this.carrinho) {
                const novoEstoque = item.produto.estoque_atual - item.quantidade;
                await API.produtos.patch(item.produto.id, {
                    estoque_atual: novoEstoque
                });

                // Registrar movimentação de saída
                await API.movimentacoes.create({
                    produto_id: item.produto.id,
                    produto_nome: item.produto.nome,
                    tipo: 'saida',
                    quantidade: item.quantidade,
                    motivo: 'Venda',
                    data: new Date().toISOString(),
                    usuario: 'Sistema'
                });
            }

            Utils.showToast('Venda finalizada com sucesso!', 'success');
            
            // Limpar carrinho e recarregar produtos
            this.carrinho = [];
            document.getElementById('observacoes').value = '';
            this.renderCarrinho();
            await this.carregarProdutos();

        } catch (error) {
            console.error('Erro ao finalizar venda:', error);
            Utils.showToast('Erro ao finalizar venda', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Setup event listeners
    setupEventListeners() {
        // Filtros de categoria
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filtroAtual = e.target.dataset.filter;
                this.renderProdutos(this.filtroAtual);
            });
        });

        // Busca de produtos
        const searchInput = document.getElementById('search-produto');
        searchInput.addEventListener('input', Utils.debounce((e) => {
            this.renderProdutos(this.filtroAtual, e.target.value);
        }, 300));

        // Botões do carrinho
        document.getElementById('btn-limpar').addEventListener('click', () => this.limparCarrinho());
        document.getElementById('btn-finalizar').addEventListener('click', () => this.finalizarVenda());
    }
};
