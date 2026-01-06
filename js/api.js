// API Helper para interagir com a RESTful Table API

const API = {
    // Base da API (usar caminhos relativos)
    baseUrl: 'tables/',

    // Helper para fazer requisições
    async request(url, options = {}) {
        try {
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Erro na requisição: ${response.status} - ${errorText}`);
            }

            // DELETE retorna 204 No Content
            if (response.status === 204) {
                return null;
            }

            return await response.json();
        } catch (error) {
            console.error('Erro na API:', error);
            throw error;
        }
    },

    // ===== PRODUTOS =====
    produtos: {
        // Listar todos os produtos
        async list(page = 1, limit = 100) {
            return await API.request(`${API.baseUrl}produtos?page=${page}&limit=${limit}`);
        },

        // Buscar produto por ID
        async get(id) {
            return await API.request(`${API.baseUrl}produtos/${id}`);
        },

        // Criar novo produto
        async create(data) {
            return await API.request(`${API.baseUrl}produtos`, {
                method: 'POST',
                body: JSON.stringify(data)
            });
        },

        // Atualizar produto completo
        async update(id, data) {
            return await API.request(`${API.baseUrl}produtos/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
        },

        // Atualizar parcialmente produto
        async patch(id, data) {
            return await API.request(`${API.baseUrl}produtos/${id}`, {
                method: 'PATCH',
                body: JSON.stringify(data)
            });
        },

        // Deletar produto
        async delete(id) {
            return await API.request(`${API.baseUrl}produtos/${id}`, {
                method: 'DELETE'
            });
        }
    },

    // ===== VENDAS =====
    vendas: {
        // Listar todas as vendas
        async list(page = 1, limit = 100) {
            return await API.request(`${API.baseUrl}vendas?page=${page}&limit=${limit}&sort=-created_at`);
        },

        // Buscar venda por ID
        async get(id) {
            return await API.request(`${API.baseUrl}vendas/${id}`);
        },

        // Criar nova venda
        async create(data) {
            return await API.request(`${API.baseUrl}vendas`, {
                method: 'POST',
                body: JSON.stringify(data)
            });
        },

        // Deletar venda
        async delete(id) {
            return await API.request(`${API.baseUrl}vendas/${id}`, {
                method: 'DELETE'
            });
        }
    },

    // ===== MOVIMENTAÇÕES =====
    movimentacoes: {
        // Listar todas as movimentações
        async list(page = 1, limit = 100) {
            return await API.request(`${API.baseUrl}movimentacoes?page=${page}&limit=${limit}&sort=-created_at`);
        },

        // Buscar movimentação por ID
        async get(id) {
            return await API.request(`${API.baseUrl}movimentacoes/${id}`);
        },

        // Criar nova movimentação
        async create(data) {
            return await API.request(`${API.baseUrl}movimentacoes`, {
                method: 'POST',
                body: JSON.stringify(data)
            });
        },

        // Deletar movimentação
        async delete(id) {
            return await API.request(`${API.baseUrl}movimentacoes/${id}`, {
                method: 'DELETE'
            });
        }
    }
};
