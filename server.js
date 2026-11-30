// ============================================================================
// AULA 13 - PROGRAMAÇÃO BACK-END I: INTEGRAÇÃO EXPRESS + SUPABASE
// Ciclo Final do CRUD: UPDATE (PUT / PATCH) e DELETE com Precisão Cirúrgica
// Tema: Padaria & Confeitaria (Tabela: encomendas)
// ============================================================================

const express = require('express');
const cors = require('cors');
const supabase = require('./supabaseClient');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares essenciais para interpretar JSON no req.body
app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------------
// [R] READ - Listar todas as encomendas (Aula 11)
// ----------------------------------------------------------------------------
app.get('/api/encomendas', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('encomendas')
      .select('*')
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao buscar encomendas.' });
  }
});

// ----------------------------------------------------------------------------
// [C] CREATE - Cadastrar uma nova encomenda (Aula 12)
// ----------------------------------------------------------------------------
app.post('/api/encomendas', async (req, res) => {
  try {
    const { cliente, bolo_sabor, peso_kg, entregue } = req.body;

    if (!cliente || !bolo_sabor || peso_kg === undefined) {
      return res.status(400).json({
        erro: 'Campos obrigatórios: cliente, bolo_sabor e peso_kg.'
      });
    }

    const { data, error } = await supabase
      .from('encomendas')
      .insert([{
        cliente,
        bolo_sabor,
        peso_kg,
        entregue: entregue !== undefined ? entregue : false
      }])
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    return res.status(201).json({
      mensagem: 'Encomenda cadastrada com sucesso!',
      encomenda: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao criar encomenda.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE TOTAL (PUT) - Substitui todos os dados da encomenda pelo ID
// ----------------------------------------------------------------------------
app.put('/api/encomendas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL
    const { cliente, bolo_sabor, peso_kg, entregue } = req.body;

    // 1. O Porteiro: Validação básica do ID e campos obrigatórios do PUT
    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID informado na URL deve ser numérico.' });
    }
    if (!cliente || !bolo_sabor || peso_kg === undefined) {
      return res.status(400).json({
        erro: 'No método PUT, envie todos os campos: cliente, bolo_sabor e peso_kg.'
      });
    }

    // 2. Execução com Mira Cirúrgica (.eq) + .select() para confirmar alteração
    const { data, error } = await supabase
      .from('encomendas')
      .update({
        cliente,
        bolo_sabor,
        peso_kg,
        entregue: entregue !== undefined ? entregue : false
      })
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    // 3. O Arquivista: Verifica se algum registro foi realmente encontrado
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Encomenda com ID ${id} não encontrada para atualização!`
      });
    }

    return res.status(200).json({
      mensagem: 'Encomenda atualizada por completo (PUT)!',
      encomenda: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [U] UPDATE PARCIAL (PATCH) - Altera apenas os campos enviados no JSON
// Ideal para o teste: { "peso_kg": 3.0, "entregue": true }
// ----------------------------------------------------------------------------
app.patch('/api/encomendas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const camposParaAtualizar = req.body;

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'ID inválido.' });
    }
    if (!camposParaAtualizar || Object.keys(camposParaAtualizar).length === 0) {
      return res.status(400).json({ erro: 'Envie ao menos um campo no corpo da requisição.' });
    }

    const { data, error } = await supabase
      .from('encomendas')
      .update(camposParaAtualizar)
      .eq('id', id) // TRAVA DE SEGURANÇA OBRIGATÓRIA!
      .select();

    if (error) return res.status(400).json({ erro: error.message });

    if (data.length === 0) {
      return res.status(404).json({ erro: `Encomenda ID ${id} não encontrada.` });
    }

    return res.status(200).json({
      mensagem: 'Encomenda atualizada com sucesso (PATCH)!',
      encomenda: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno no servidor.' });
  }
});

// ----------------------------------------------------------------------------
// [D] DELETE CIRÚRGICO - Cancela e remove permanentemente apenas o ID especificado
// ----------------------------------------------------------------------------
app.delete('/api/encomendas/:id', async (req, res) => {
  try {
    const { id } = req.params; // Captura o ID da URL

    if (isNaN(Number(id))) {
      return res.status(400).json({ erro: 'O ID deve ser um número válido.' });
    }

    // Executa exclusão garantindo que afete APENAS o ID correto
    const { data, error } = await supabase
      .from('encomendas')
      .delete()
      .eq('id', id) // SEM ISSO, APAGARIA A TABELA INTEIRA!
      .select();    // Retorna a linha apagada para sabermos se ela existia

    if (error) return res.status(400).json({ erro: error.message });

    // Se data vier vazio, o ID não existia no banco
    if (data.length === 0) {
      return res.status(404).json({
        erro: `Encomenda com ID ${id} não encontrada para exclusão!`
      });
    }

    return res.status(200).json({
      mensagem: 'Encomenda cancelada e excluída permanentemente com sucesso!',
      encomenda_apagada: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Falha interna ao excluir encomenda.' });
  }
});

// ----------------------------------------------------------------------------
// [BÔNUS] MARCAR COMO ENTREGUE (Atalho PATCH para status de entrega)
// ----------------------------------------------------------------------------
app.patch('/api/encomendas/:id/entregar', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('encomendas')
      .update({ entregue: true })
      .eq('id', id)
      .select();

    if (error) return res.status(400).json({ erro: error.message });
    if (data.length === 0) return res.status(404).json({ erro: 'Encomenda não encontrada.' });

    return res.status(200).json({
      mensagem: 'Encomenda marcada como entregue!',
      encomenda: data[0]
    });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro interno ao atualizar entrega.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor da Padaria & Confeitaria rodando em http://localhost:${PORT}`);
});