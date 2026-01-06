// Módulo de Vendas e Relatórios

const Vendas = {
    vendas: [],

    // Inicializar módulo
    async init() {
        await this.carregarVendas();
        this.calcularEstatisticas();
        this.renderTabela();
    },

    // Carregar vendas da API
    async carregarVendas() {
        try {
            Utils.showLoading();
            const response = await API.vendas.list(1, 1000); // Carregar todas
            this.vendas = response.data || [];
        } catch (error) {
            console.error('Erro ao carregar vendas:', error);
            Utils.showToast('Erro ao carregar vendas', 'error');
        } finally {
            Utils.hideLoading();
        }
    },

    // Calcular estatísticas
    calcularEstatisticas() {
        const hoje = Utils.startOfDay();
        const inicioSemana = Utils.startOfWeek();

        // Vendas de hoje
        const vendasHoje = this.vendas.filter(v => {
            const dataVenda = new Date(v.data_venda || v.created_at);
            return dataVenda >= hoje;
        });

        const totalHoje = vendasHoje.reduce((sum, v) => sum + v.total, 0);
        const qtdVendasHoje = vendasHoje.length;

        // Vendas da semana
        const vendasSemana = this.vendas.filter(v => {
            const dataVenda = new Date(v.data_venda || v.created_at);
            return dataVenda >= inicioSemana;
        });

        const totalSemana = vendasSemana.reduce((sum, v) => sum + v.total, 0);

        // Ticket médio
        const ticketMedio = this.vendas.length > 0 ? 
            this.vendas.reduce((sum, v) => sum + v.total, 0) / this.vendas.length : 0;

        // Atualizar cards
        document.getElementById('stat-hoje').textContent = Utils.formatMoney(totalHoje);
        document.getElementById('stat-vendas-hoje').textContent = qtdVendasHoje;
        document.getElementById('stat-semana').textContent = Utils.formatMoney(totalSemana);
        document.getElementById('stat-ticket').textContent = Utils.formatMoney(ticketMedio);
    },

    // Renderizar tabela de vendas
    renderTabela() {
        const tbody = document.getElementById('vendas-tbody');
        
        if (this.vendas.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-light);">Nenhuma venda registrada</td></tr>';
            return;
        }

        tbody.innerHTML = this.vendas.map(v => {
            const itens = JSON.parse(v.itens || '[]');
            const qtdItens = itens.reduce((sum, item) => sum + item.quantidade, 0);
            
            let pagamentoIcon = '💵';
            if (v.forma_pagamento === 'cartao_debito' || v.forma_pagamento === 'cartao_credito') {
                pagamentoIcon = '💳';
            } else if (v.forma_pagamento === 'pix') {
                pagamentoIcon = '📱';
            }

            return `
                <tr>
                    <td>${Utils.formatDateTime(v.data_venda || v.created_at)}</td>
                    <td><strong>${Utils.formatMoney(v.total)}</strong></td>
                    <td>
                        <span class="badge badge-info">
                            ${pagamentoIcon} ${this.formatFormaPagamento(v.forma_pagamento)}
                        </span>
                    </td>
                    <td>${qtdItens} ${qtdItens === 1 ? 'item' : 'itens'}</td>
                    <td>
                        <button class="action-btn" onclick="Vendas.verDetalhes('${v.id}')" title="Ver detalhes">
                            <i class="fas fa-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    // Formatar forma de pagamento
    formatFormaPagamento(forma) {
        const formas = {
            'dinheiro': 'Dinheiro',
            'cartao_debito': 'Débito',
            'cartao_credito': 'Crédito',
            'pix': 'PIX'
        };
        return formas[forma] || forma;
    },

    // Ver detalhes da venda
    async verDetalhes(id) {
        try {
            Utils.showLoading();
            const venda = await API.vendas.get(id);
            const itens = JSON.parse(venda.itens || '[]');
            
            const html = `
                <div style="padding: 10px 0;">
                    <h4 style="margin-bottom: 15px; color: var(--dark);">Informações da Venda</h4>
                    <p style="margin-bottom: 10px;">
                        <strong>Data/Hora:</strong> ${Utils.formatDateTime(venda.data_venda || venda.created_at)}
                    </p>
                    <p style="margin-bottom: 10px;">
                        <strong>Forma de Pagamento:</strong> ${this.formatFormaPagamento(venda.forma_pagamento)}
                    </p>
                    ${venda.observacoes ? `<p style="margin-bottom: 10px;"><strong>Observações:</strong> ${Utils.escapeHtml(venda.observacoes)}</p>` : ''}
                    
                    <h4 style="margin: 20px 0 15px; color: var(--dark);">Itens da Venda</h4>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead style="background: var(--light);">
                            <tr>
                                <th style="padding: 10px; text-align: left; border-bottom: 2px solid var(--border);">Produto</th>
                                <th style="padding: 10px; text-align: center; border-bottom: 2px solid var(--border);">Qtd</th>
                                <th style="padding: 10px; text-align: right; border-bottom: 2px solid var(--border);">Preço Unit.</th>
                                <th style="padding: 10px; text-align: right; border-bottom: 2px solid var(--border);">Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itens.map(item => `
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid var(--border);">${Utils.escapeHtml(item.produto_nome)}</td>
                                    <td style="padding: 10px; text-align: center; border-bottom: 1px solid var(--border);">${item.quantidade}</td>
                                    <td style="padding: 10px; text-align: right; border-bottom: 1px solid var(--border);">${Utils.formatMoney(item.preco_unitario)}</td>
                                    <td style="padding: 10px; text-align: right; border-bottom: 1px solid var(--border);"><strong>${Utils.formatMoney(item.subtotal)}</strong></td>
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot>
                            <tr style="background: var(--light);">
                                <td colspan="3" style="padding: 15px; text-align: right; font-weight: 600; font-size: 16px; border-top: 2px solid var(--border);">Total:</td>
                                <td style="padding: 15px; text-align: right; font-weight: 700; font-size: 18px; color: var(--success); border-top: 2px solid var(--border);">${Utils.formatMoney(venda.total)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            `;
            
            document.getElementById('venda-detalhes-body').innerHTML = html;
            Utils.openModal('modal-venda-detalhes');
        } catch (error) {
            console.error('Erro ao carregar detalhes da venda:', error);
            Utils.showToast('Erro ao carregar detalhes', 'error');
        } finally {
            Utils.hideLoading();
        }
    }
};
