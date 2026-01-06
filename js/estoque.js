// Módulo de Estoque

const Estoque = {
    produtos: [],
    movimentacoes: [],

    // Inicializar módulo
    async init() {
        await this.carregarDados();
        this.setupEventListeners();
    },

    // Carregar dados
    async carregarDados() {
        try {
            Utils.showLoading();
            const [produtosRes, movimentacoesRes] = await Promise.all([
                API.produtos.list(),
                API.movimentacoes.list()
            ]);
            
            this.produtos = produtosRes.data || [];
            this.movimentacoes = movimentacoesRes.data || [];
            
            this.renderAlertas();
            this.renderMovimentacoes();
            this.popularSelectProdutos();
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
            Utils.showToast('Erro ao carregar dados', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Renderizar alertas de estoque baixo
    renderAlertas() {
        const container = document.getElementById('estoque-alerts');
        
        const produtosBaixo = this.produtos.filter(p => 
            p.ativo && p.estoque_atual > 0 && p.estoque_atual <= p.estoque_minimo
        );
        
        const produtosEsgotados = this.produtos.filter(p => 
            p.ativo && p.estoque_atual === 0
        );

        if (produtosBaixo.length === 0 && produtosEsgotados.length === 0) {
            container.innerHTML = '';
            return;
        }

        let html = '<h3 style="margin-bottom: 15px; font-size: 16px;">⚠️ Alertas de Estoque</h3>';

        if (produtosEsgotados.length > 0) {
            html += produtosEsgotados.map(p => `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i>
                    <div>
                        <strong>${Utils.escapeHtml(p.nome)}</strong> está esgotado!
                    </div>
                </div>
            `).join('');
        }

        if (produtosBaixo.length > 0) {
            html += produtosBaixo.map(p => `
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <div>
                        <strong>${Utils.escapeHtml(p.nome)}</strong> com estoque baixo: ${p.estoque_atual} ${p.unidade}
                    </div>
                </div>
            `).join('');
        }

        container.innerHTML = html;
    },

    // Renderizar tabela de movimentações
    renderMovimentacoes() {
        const tbody = document.getElementById('movimentacoes-tbody');
        
        if (this.movimentacoes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color: var(--text-light);">Nenhuma movimentação registrada</td></tr>';
            return;
        }

        tbody.innerHTML = this.movimentacoes.map(m => {
            const tipoClass = m.tipo === 'entrada' ? 'badge-success' : 'badge-danger';
            const tipoIcon = m.tipo === 'entrada' ? 'fa-arrow-down' : 'fa-arrow-up';
            const tipoText = m.tipo === 'entrada' ? 'Entrada' : 'Saída';
            
            return `
                <tr>
                    <td>${Utils.formatDateTime(m.data || m.created_at)}</td>
                    <td>${Utils.escapeHtml(m.produto_nome)}</td>
                    <td>
                        <span class="badge ${tipoClass}">
                            <i class="fas ${tipoIcon}"></i> ${tipoText}
                        </span>
                    </td>
                    <td><strong>${m.quantidade}</strong></td>
                    <td>${Utils.escapeHtml(m.motivo)}</td>
                    <td>${Utils.escapeHtml(m.usuario)}</td>
                </tr>
            `;
        }).join('');
    },

    // Popular select de produtos no modal
    popularSelectProdutos() {
        const select = document.getElementById('mov-produto');
        const produtosAtivos = this.produtos.filter(p => p.ativo);
        
        select.innerHTML = '<option value="">Selecione um produto</option>' +
            produtosAtivos.map(p => `
                <option value="${p.id}" data-estoque="${p.estoque_atual}">
                    ${Utils.escapeHtml(p.nome)} (Estoque: ${p.estoque_atual} ${p.unidade})
                </option>
            `).join('');
    },

    // Abrir modal de entrada
    novaEntrada() {
        document.getElementById('modal-movimentacao-titulo').textContent = 'Nova Entrada de Estoque';
        document.getElementById('mov-tipo').value = 'entrada';
        Utils.clearForm('form-movimentacao');
        Utils.openModal('modal-movimentacao');
    },

    // Abrir modal de saída
    novaSaida() {
        document.getElementById('modal-movimentacao-titulo').textContent = 'Nova Saída de Estoque';
        document.getElementById('mov-tipo').value = 'saida';
        Utils.clearForm('form-movimentacao');
        Utils.openModal('modal-movimentacao');
    },

    // Salvar movimentação
    async salvarMovimentacao() {
        if (!Utils.validateForm('form-movimentacao')) {
            Utils.showToast('Preencha todos os campos obrigatórios', 'warning');
            return;
        }

        const tipo = document.getElementById('mov-tipo').value;
        const produtoId = document.getElementById('mov-produto').value;
        const quantidade = parseInt(document.getElementById('mov-quantidade').value);
        const motivo = document.getElementById('mov-motivo').value;
        const usuario = document.getElementById('mov-usuario').value;

        if (!produtoId) {
            Utils.showToast('Selecione um produto', 'warning');
            return;
        }

        try {
            Utils.showLoading();

            // Buscar produto atual
            const produto = await API.produtos.get(produtoId);
            
            // Calcular novo estoque
            let novoEstoque;
            if (tipo === 'entrada') {
                novoEstoque = produto.estoque_atual + quantidade;
            } else {
                novoEstoque = produto.estoque_atual - quantidade;
                
                if (novoEstoque < 0) {
                    Utils.showToast('Quantidade de saída maior que o estoque disponível', 'error');
                    return;
                }
            }

            // Atualizar estoque do produto
            await API.produtos.patch(produtoId, {
                estoque_atual: novoEstoque
            });

            // Criar movimentação
            await API.movimentacoes.create({
                produto_id: produtoId,
                produto_nome: produto.nome,
                tipo: tipo,
                quantidade: quantidade,
                motivo: motivo,
                data: new Date().toISOString(),
                usuario: usuario
            });

            Utils.showToast(`${tipo === 'entrada' ? 'Entrada' : 'Saída'} registrada com sucesso`, 'success');
            Utils.closeModal('modal-movimentacao');
            await this.carregarDados();
            
            // Recarregar produtos nas outras páginas
            if (typeof PDV !== 'undefined') {
                await PDV.carregarProdutos();
            }
            if (typeof Produtos !== 'undefined') {
                await Produtos.carregarProdutos();
            }

        } catch (error) {
            console.error('Erro ao salvar movimentação:', error);
            Utils.showToast('Erro ao salvar movimentação', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Setup event listeners
    setupEventListeners() {
        document.getElementById('btn-nova-entrada').addEventListener('click', () => this.novaEntrada());
        document.getElementById('btn-nova-saida').addEventListener('click', () => this.novaSaida());
        document.getElementById('btn-salvar-movimentacao').addEventListener('click', () => this.salvarMovimentacao());
    }
};
