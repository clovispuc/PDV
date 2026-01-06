// Módulo de Produtos

const Produtos = {
    produtos: [],
    produtoEditando: null,

    // Inicializar módulo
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
            this.renderTabela();
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            Utils.showToast('Erro ao carregar produtos', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Renderizar tabela de produtos
    renderTabela() {
        const tbody = document.getElementById('produtos-tbody');
        
        if (this.produtos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: var(--text-light);">Nenhum produto cadastrado</td></tr>';
            return;
        }

        tbody.innerHTML = this.produtos.map(p => {
            const estoqueClass = p.estoque_atual === 0 ? 'badge-danger' : 
                (p.estoque_atual <= p.estoque_minimo ? 'badge-warning' : 'badge-success');
            const statusClass = p.ativo ? 'badge-success' : 'badge-danger';
            
            return `
                <tr>
                    <td>${Utils.escapeHtml(p.nome)}</td>
                    <td><span class="badge badge-info">${p.categoria === 'bebida' ? 'Bebida' : 'Refeição'}</span></td>
                    <td>${Utils.formatMoney(p.preco)}</td>
                    <td><span class="badge ${estoqueClass}">${p.estoque_atual} ${p.unidade}</span></td>
                    <td>${p.unidade}</td>
                    <td><span class="badge ${statusClass}">${p.ativo ? 'Ativo' : 'Inativo'}</span></td>
                    <td>
                        <button class="action-btn" onclick="Produtos.editarProduto('${p.id}')" title="Editar">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" onclick="Produtos.deletarProduto('${p.id}')" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    // Abrir modal para novo produto
    novoProduto() {
        this.produtoEditando = null;
        document.getElementById('modal-produto-titulo').textContent = 'Novo Produto';
        Utils.clearForm('form-produto');
        document.getElementById('produto-id').value = '';
        document.getElementById('produto-ativo').checked = true;
        Utils.openModal('modal-produto');
    },

    // Editar produto
    async editarProduto(id) {
        try {
            Utils.showLoading();
            const produto = await API.produtos.get(id);
            this.produtoEditando = produto;
            
            document.getElementById('modal-produto-titulo').textContent = 'Editar Produto';
            document.getElementById('produto-id').value = produto.id;
            document.getElementById('produto-nome').value = produto.nome;
            document.getElementById('produto-categoria').value = produto.categoria;
            document.getElementById('produto-unidade').value = produto.unidade;
            document.getElementById('produto-preco').value = produto.preco;
            document.getElementById('produto-estoque').value = produto.estoque_atual;
            document.getElementById('produto-estoque-minimo').value = produto.estoque_minimo;
            document.getElementById('produto-ativo').checked = produto.ativo;
            
            Utils.openModal('modal-produto');
        } catch (error) {
            console.error('Erro ao carregar produto:', error);
            Utils.showToast('Erro ao carregar produto', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Salvar produto
    async salvarProduto() {
        if (!Utils.validateForm('form-produto')) {
            Utils.showToast('Preencha todos os campos obrigatórios', 'warning');
            return;
        }

        const id = document.getElementById('produto-id').value;
        const dados = {
            nome: document.getElementById('produto-nome').value,
            categoria: document.getElementById('produto-categoria').value,
            unidade: document.getElementById('produto-unidade').value,
            preco: parseFloat(document.getElementById('produto-preco').value),
            estoque_atual: parseInt(document.getElementById('produto-estoque').value),
            estoque_minimo: parseInt(document.getElementById('produto-estoque-minimo').value),
            ativo: document.getElementById('produto-ativo').checked
        };

        try {
            Utils.showLoading();

            if (id) {
                // Atualizar produto existente
                await API.produtos.update(id, dados);
                Utils.showToast('Produto atualizado com sucesso', 'success');
            } else {
                // Criar novo produto
                await API.produtos.create(dados);
                Utils.showToast('Produto criado com sucesso', 'success');
            }

            Utils.closeModal('modal-produto');
            await this.carregarProdutos();
            
            // Se estiver na página PDV, recarregar produtos
            if (typeof PDV !== 'undefined') {
                await PDV.carregarProdutos();
            }

        } catch (error) {
            console.error('Erro ao salvar produto:', error);
            Utils.showToast('Erro ao salvar produto', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Deletar produto
    async deletarProduto(id) {
        if (!Utils.confirm('Tem certeza que deseja excluir este produto?')) {
            return;
        }

        try {
            Utils.showLoading();
            await API.produtos.delete(id);
            Utils.showToast('Produto excluído com sucesso', 'success');
            await this.carregarProdutos();
            
            // Se estiver na página PDV, recarregar produtos
            if (typeof PDV !== 'undefined') {
                await PDV.carregarProdutos();
            }
        } catch (error) {
            console.error('Erro ao deletar produto:', error);
            Utils.showToast('Erro ao deletar produto', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Setup event listeners
    setupEventListeners() {
        document.getElementById('btn-novo-produto').addEventListener('click', () => this.novoProduto());
        document.getElementById('btn-salvar-produto').addEventListener('click', () => this.salvarProduto());
    }
};
