import { v4 as uuidv4 } from 'uuid';
import type { MenuItem, Cliente, Pedido, PedidoItem, StatusPedido, FormaPagamento, LoyaltyInfo } from '../types';

const KEYS = {
  MENU: 'ufos_menu_items',
  CLIENTES: 'ufos_clientes',
  PEDIDOS: 'ufos_pedidos',
  THEME: 'ufos_theme',
  COVER: 'ufos_cover_image',
};

const LOYALTY_THRESHOLD = 24; // Minimum order value for a loyalty point
const LOYALTY_GOAL = 10; // Points needed for a free item

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {}
  return fallback;
}

function save<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// --- Migrate old clients without loyalty fields ---
function migrateClientes(clientes: Cliente[]): Cliente[] {
  let changed = false;
  const migrated = clientes.map(c => {
    if (c.pontos_fidelidade === undefined || c.pontos_fidelidade === null) {
      changed = true;
      return { ...c, pontos_fidelidade: 0, resgates_realizados: 0 };
    }
    if (c.resgates_realizados === undefined || c.resgates_realizados === null) {
      changed = true;
      return { ...c, resgates_realizados: 0 };
    }
    return c;
  });
  if (changed) save(KEYS.CLIENTES, migrated);
  return migrated;
}

// --- Migrate old pedidos without loyalty fields ---
function migratePedidos(pedidos: Pedido[]): Pedido[] {
  let changed = false;
  const migrated = pedidos.map(p => {
    if (p.ponto_fidelidade_concedido === undefined) {
      changed = true;
      return { ...p, ponto_fidelidade_concedido: false, resgate_fidelidade: false };
    }
    return p;
  });
  if (changed) save(KEYS.PEDIDOS, migrated);
  return migrated;
}

// --- Migrate old menu items without ingredientes/imagem ---
function migrateMenuItems(items: MenuItem[]): MenuItem[] {
  let changed = false;
  const migrated = items.map(item => {
    let m = item;
    if ((m as any).ingredientes === undefined) {
      changed = true;
      m = { ...m, ingredientes: [] };
    }
    if ((m as any).imagem === undefined) {
      changed = true;
      m = { ...m, imagem: null };
    }
    return m;
  });
  if (changed) save(KEYS.MENU, migrated);
  return migrated;
}

// --- Seed default menu ---
const DEFAULT_MENU: Omit<MenuItem, 'id' | 'data_criacao'>[] = [
  { nome: 'X-Burger', categoria: 'Hambúrgueres', preco: 18.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Queijo', 'Ketchup', 'Mostarda'], imagem: null },
  { nome: 'X-Salada', categoria: 'Hambúrgueres', preco: 20.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Queijo', 'Alface', 'Tomate', 'Ketchup', 'Mostarda'], imagem: null },
  { nome: 'X-Bacon', categoria: 'Hambúrgueres', preco: 22.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Queijo', 'Bacon', 'Ketchup', 'Mostarda'], imagem: null },
  { nome: 'X-Tudo', categoria: 'Hambúrgueres', preco: 28.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Queijo', 'Bacon', 'Ovo', 'Alface', 'Tomate', 'Presunto', 'Ketchup', 'Mostarda', 'Maionese'], imagem: null },
  { nome: 'X-Egg', categoria: 'Hambúrgueres', preco: 20.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Queijo', 'Ovo', 'Ketchup', 'Mostarda'], imagem: null },
  { nome: 'Smash Burger', categoria: 'Hambúrgueres', preco: 25.00, ativo: true, ingredientes: ['Pão brioche', 'Smash de carne', 'Queijo cheddar', 'Cebola caramelizada', 'Molho especial'], imagem: null },
  { nome: 'UFO Special', categoria: 'Hambúrgueres', preco: 32.00, ativo: true, ingredientes: ['Pão brioche', 'Duplo smash', 'Queijo cheddar', 'Bacon crocante', 'Cebola roxa', 'Alface americana', 'Molho UFO'], imagem: null },
  { nome: "Ufo's Calabresa", categoria: 'Hambúrgueres', preco: 24.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Calabresa', 'Queijo', 'Cebola', 'Molho especial'], imagem: null },
  { nome: "Ufo's Egg", categoria: 'Hambúrgueres', preco: 22.00, ativo: true, ingredientes: ['Pão', 'Hambúrguer', 'Ovo', 'Queijo', 'Bacon', 'Molho especial'], imagem: null },
  { nome: 'Batata Frita P', categoria: 'Acompanhamentos', preco: 10.00, ativo: true, ingredientes: ['Batata', 'Sal'], imagem: null },
  { nome: 'Batata Frita G', categoria: 'Acompanhamentos', preco: 15.00, ativo: true, ingredientes: ['Batata', 'Sal'], imagem: null },
  { nome: 'Onion Rings', categoria: 'Acompanhamentos', preco: 14.00, ativo: true, ingredientes: ['Cebola', 'Farinha panko', 'Temperos'], imagem: null },
  { nome: 'Nuggets 10un', categoria: 'Acompanhamentos', preco: 16.00, ativo: true, ingredientes: ['Frango empanado'], imagem: null },
  { nome: 'Coca-Cola 350ml', categoria: 'Bebidas', preco: 6.00, ativo: true, ingredientes: [], imagem: null },
  { nome: 'Guaraná 350ml', categoria: 'Bebidas', preco: 6.00, ativo: true, ingredientes: [], imagem: null },
  { nome: 'Suco Natural', categoria: 'Bebidas', preco: 8.00, ativo: true, ingredientes: ['Fruta natural', 'Água'], imagem: null },
  { nome: 'Água Mineral', categoria: 'Bebidas', preco: 4.00, ativo: true, ingredientes: [], imagem: null },
  { nome: 'Milkshake', categoria: 'Bebidas', preco: 15.00, ativo: true, ingredientes: ['Sorvete', 'Leite', 'Calda'], imagem: null },
];

export function seedMenuIfEmpty(): MenuItem[] {
  let items = load<MenuItem[]>(KEYS.MENU, []);
  if (items.length === 0) {
    const now = new Date().toISOString();
    items = DEFAULT_MENU.map(m => ({
      ...m,
      id: uuidv4(),
      data_criacao: now,
    }));
    save(KEYS.MENU, items);
  } else {
    items = migrateMenuItems(items);
  }
  return items;
}

// --- Menu CRUD ---
export function getMenuItems(): MenuItem[] {
  const items = load<MenuItem[]>(KEYS.MENU, []);
  return migrateMenuItems(items);
}

export function getMenuItemById(id: string): MenuItem | undefined {
  return getMenuItems().find(i => i.id === id);
}

export function addMenuItem(data: Omit<MenuItem, 'id' | 'data_criacao'>): MenuItem {
  const items = getMenuItems();
  const item: MenuItem = {
    ...data,
    id: uuidv4(),
    data_criacao: new Date().toISOString(),
  };
  items.push(item);
  save(KEYS.MENU, items);
  return item;
}

export function updateMenuItem(id: string, data: Partial<MenuItem>): MenuItem | null {
  const items = getMenuItems();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...data };
  save(KEYS.MENU, items);
  return items[idx];
}

export function deleteMenuItem(id: string): boolean {
  let items = getMenuItems();
  const len = items.length;
  items = items.filter(i => i.id !== id);
  if (items.length < len) {
    save(KEYS.MENU, items);
    return true;
  }
  return false;
}

// --- Clientes CRUD ---
export function getClientes(): Cliente[] {
  const raw = load<Cliente[]>(KEYS.CLIENTES, []);
  return migrateClientes(raw);
}

export function getClienteById(id: string): Cliente | undefined {
  return getClientes().find(c => c.id === id);
}

export function findClienteByNome(nome: string): Cliente | undefined {
  return getClientes().find(c => c.nome.toLowerCase() === nome.toLowerCase());
}

export function addCliente(data: { nome: string; bloco: string; telefone: string }): Cliente {
  const clientes = getClientes();
  const cliente: Cliente = {
    id: uuidv4(),
    nome: data.nome,
    bloco: data.bloco,
    telefone: data.telefone,
    data_cadastro: new Date().toISOString(),
    total_gasto: 0,
    ultimo_pedido: null,
    pontos_fidelidade: 0,
    resgates_realizados: 0,
  };
  clientes.push(cliente);
  save(KEYS.CLIENTES, clientes);
  return cliente;
}

export function updateCliente(id: string, data: Partial<Cliente>): Cliente | null {
  const clientes = getClientes();
  const idx = clientes.findIndex(c => c.id === id);
  if (idx === -1) return null;
  clientes[idx] = { ...clientes[idx], ...data };
  save(KEYS.CLIENTES, clientes);
  return clientes[idx];
}

export function deleteCliente(id: string): boolean {
  let clientes = getClientes();
  const len = clientes.length;
  clientes = clientes.filter(c => c.id !== id);
  if (clientes.length < len) {
    save(KEYS.CLIENTES, clientes);
    return true;
  }
  return false;
}

function recalcClienteTotals(clienteId: string) {
  const pedidos = getPedidos().filter(p => p.cliente_id === clienteId && p.status !== 'Cancelado');
  const total_gasto = pedidos.reduce((sum, p) => sum + p.total, 0);
  const sorted = pedidos.sort((a, b) => new Date(b.data + 'T' + b.hora).getTime() - new Date(a.data + 'T' + a.hora).getTime());
  const ultimo_pedido = sorted.length > 0 ? sorted[0].data : null;
  
  // Recalculate loyalty points from pedidos
  const pontos = pedidos.filter(p => p.ponto_fidelidade_concedido).length;
  
  updateCliente(clienteId, { total_gasto, ultimo_pedido, pontos_fidelidade: pontos });
}

// --- Loyalty System ---
export function getLoyaltyInfo(clienteId: string, orderTotal: number): LoyaltyInfo {
  const cliente = getClienteById(clienteId);
  const pedidos = getPedidos().filter(p => p.cliente_id === clienteId && p.status !== 'Cancelado');
  
  if (!cliente) {
    return {
      isFirstOrder: true,
      pontosAtuais: 0,
      pontosAposEssePedido: orderTotal >= LOYALTY_THRESHOLD ? 1 : 0,
      ganhouPonto: orderTotal >= LOYALTY_THRESHOLD,
      atingiu10Pontos: false,
      podeResgatar: false,
      resgatesRealizados: 0,
      totalPedidosQualificados: 0,
    };
  }

  const isFirstOrder = pedidos.length === 0;
  const pontosAtuais = cliente.pontos_fidelidade;
  const ganhouPonto = orderTotal >= LOYALTY_THRESHOLD;
  const pontosAposEssePedido = pontosAtuais + (ganhouPonto ? 1 : 0);
  
  // Check if they reach 10 points (or a multiple of 10)
  const pontosEfetivos = pontosAposEssePedido - (cliente.resgates_realizados * LOYALTY_GOAL);
  const atingiu10Pontos = ganhouPonto && pontosEfetivos >= LOYALTY_GOAL;
  
  // Can redeem if they already have enough points (before this order)
  const pontosEfetivosAtuais = pontosAtuais - (cliente.resgates_realizados * LOYALTY_GOAL);
  const podeResgatar = pontosEfetivosAtuais >= LOYALTY_GOAL;

  return {
    isFirstOrder,
    pontosAtuais,
    pontosAposEssePedido,
    ganhouPonto,
    atingiu10Pontos,
    podeResgatar,
    resgatesRealizados: cliente.resgates_realizados,
    totalPedidosQualificados: pedidos.filter(p => p.ponto_fidelidade_concedido).length,
  };
}

export function getClienteLoyaltyStatus(clienteId: string): {
  pontos: number;
  resgates: number;
  pontosParaProximoResgate: number;
  podeResgatar: boolean;
} {
  const cliente = getClienteById(clienteId);
  if (!cliente) return { pontos: 0, resgates: 0, pontosParaProximoResgate: LOYALTY_GOAL, podeResgatar: false };
  
  const pontosEfetivos = cliente.pontos_fidelidade - (cliente.resgates_realizados * LOYALTY_GOAL);
  const pontosParaProximoResgate = LOYALTY_GOAL - pontosEfetivos;
  
  return {
    pontos: cliente.pontos_fidelidade,
    resgates: cliente.resgates_realizados,
    pontosParaProximoResgate: pontosParaProximoResgate > 0 ? pontosParaProximoResgate : 0,
    podeResgatar: pontosEfetivos >= LOYALTY_GOAL,
  };
}

export function redeemLoyalty(clienteId: string): boolean {
  const cliente = getClienteById(clienteId);
  if (!cliente) return false;
  
  const pontosEfetivos = cliente.pontos_fidelidade - (cliente.resgates_realizados * LOYALTY_GOAL);
  if (pontosEfetivos < LOYALTY_GOAL) return false;
  
  updateCliente(clienteId, { resgates_realizados: cliente.resgates_realizados + 1 });
  return true;
}

// --- Pedidos CRUD ---
export function getPedidos(): Pedido[] {
  const raw = load<Pedido[]>(KEYS.PEDIDOS, []);
  return migratePedidos(raw);
}

export function getPedidoById(id: string): Pedido | undefined {
  return getPedidos().find(p => p.id === id);
}

export function addPedido(data: {
  cliente_id: string;
  cliente_nome: string;
  forma_pagamento: FormaPagamento;
  observacoes: string;
  itens: { item_id: string; item_nome: string; quantidade: number; preco_unitario: number }[];
  resgate_fidelidade?: boolean;
  item_resgatado?: string;
}): Pedido {
  const pedidos = getPedidos();
  const now = new Date();
  const pedidoId = uuidv4();
  
  const itens: PedidoItem[] = data.itens.map(i => ({
    id: uuidv4(),
    pedido_id: pedidoId,
    item_id: i.item_id,
    item_nome: i.item_nome,
    quantidade: i.quantidade,
    preco_unitario: i.preco_unitario,
    subtotal: i.quantidade * i.preco_unitario,
  }));

  const total = itens.reduce((sum, i) => sum + i.subtotal, 0);
  const ganhouPonto = total >= LOYALTY_THRESHOLD;

  const pedido: Pedido = {
    id: pedidoId,
    cliente_id: data.cliente_id,
    cliente_nome: data.cliente_nome,
    data: now.toISOString().split('T')[0],
    hora: now.toTimeString().slice(0, 5),
    total,
    forma_pagamento: data.forma_pagamento,
    status: 'Pendente',
    observacoes: data.observacoes,
    itens,
    ponto_fidelidade_concedido: ganhouPonto,
    resgate_fidelidade: data.resgate_fidelidade || false,
    item_resgatado: data.item_resgatado,
  };

  pedidos.push(pedido);
  save(KEYS.PEDIDOS, pedidos);
  
  // If redeeming loyalty, increment resgates
  if (data.resgate_fidelidade) {
    redeemLoyalty(data.cliente_id);
  }
  
  recalcClienteTotals(data.cliente_id);
  return pedido;
}

export function updatePedidoStatus(id: string, status: StatusPedido): Pedido | null {
  const pedidos = getPedidos();
  const idx = pedidos.findIndex(p => p.id === id);
  if (idx === -1) return null;
  pedidos[idx].status = status;
  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedidos[idx].cliente_id);
  return pedidos[idx];
}

export function updatePedido(id: string, data: {
  forma_pagamento?: FormaPagamento;
  observacoes?: string;
  status?: StatusPedido;
  itens?: { item_id: string; item_nome: string; quantidade: number; preco_unitario: number }[];
}): Pedido | null {
  const pedidos = getPedidos();
  const idx = pedidos.findIndex(p => p.id === id);
  if (idx === -1) return null;

  if (data.forma_pagamento) pedidos[idx].forma_pagamento = data.forma_pagamento;
  if (data.observacoes !== undefined) pedidos[idx].observacoes = data.observacoes;
  if (data.status) pedidos[idx].status = data.status;

  if (data.itens) {
    const pedidoId = pedidos[idx].id;
    const itens: PedidoItem[] = data.itens.map(i => ({
      id: uuidv4(),
      pedido_id: pedidoId,
      item_id: i.item_id,
      item_nome: i.item_nome,
      quantidade: i.quantidade,
      preco_unitario: i.preco_unitario,
      subtotal: i.quantidade * i.preco_unitario,
    }));
    pedidos[idx].itens = itens;
    pedidos[idx].total = itens.reduce((sum, i) => sum + i.subtotal, 0);
    
    // Recalculate loyalty point for this order
    pedidos[idx].ponto_fidelidade_concedido = pedidos[idx].total >= LOYALTY_THRESHOLD;
  }

  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedidos[idx].cliente_id);
  return pedidos[idx];
}

export function deletePedido(id: string): boolean {
  let pedidos = getPedidos();
  const pedido = pedidos.find(p => p.id === id);
  if (!pedido) return false;
  pedidos = pedidos.filter(p => p.id !== id);
  save(KEYS.PEDIDOS, pedidos);
  recalcClienteTotals(pedido.cliente_id);
  return true;
}

// --- Dashboard Metrics ---
export interface DashboardMetrics {
  faturamentoDiario: number;
  faturamentoMensal: number;
  ticketMedio: number;
  totalPedidos: number;
  totalPedidosHoje: number;
  produtoMaisVendido: { nome: string; quantidade: number } | null;
  pedidosPorStatus: Record<string, number>;
  faturamentoPorDia: { data: string; valor: number }[];
}

export function getDashboardMetrics(): DashboardMetrics {
  const pedidos = getPedidos();
  const hoje = new Date().toISOString().split('T')[0];
  const mesAtual = hoje.slice(0, 7);

  const pedidosAtivos = pedidos.filter(p => p.status !== 'Cancelado');
  const pedidosHoje = pedidosAtivos.filter(p => p.data === hoje);
  const pedidosMes = pedidosAtivos.filter(p => p.data.startsWith(mesAtual));

  const faturamentoDiario = pedidosHoje.reduce((s, p) => s + p.total, 0);
  const faturamentoMensal = pedidosMes.reduce((s, p) => s + p.total, 0);
  const ticketMedio = pedidosAtivos.length > 0
    ? pedidosAtivos.reduce((s, p) => s + p.total, 0) / pedidosAtivos.length
    : 0;

  // Produto mais vendido
  const itemCount: Record<string, { nome: string; quantidade: number }> = {};
  pedidosAtivos.forEach(p => {
    p.itens.forEach(i => {
      if (!itemCount[i.item_id]) {
        itemCount[i.item_id] = { nome: i.item_nome, quantidade: 0 };
      }
      itemCount[i.item_id].quantidade += i.quantidade;
    });
  });
  const produtoMaisVendido = Object.values(itemCount).sort((a, b) => b.quantidade - a.quantidade)[0] || null;

  // Pedidos por status
  const pedidosPorStatus: Record<string, number> = {};
  pedidos.forEach(p => {
    pedidosPorStatus[p.status] = (pedidosPorStatus[p.status] || 0) + 1;
  });

  // Faturamento últimos 7 dias
  const faturamentoPorDia: { data: string; valor: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const valor = pedidosAtivos.filter(p => p.data === ds).reduce((s, p) => s + p.total, 0);
    faturamentoPorDia.push({ data: ds, valor });
  }

  return {
    faturamentoDiario,
    faturamentoMensal,
    ticketMedio,
    totalPedidos: pedidos.length,
    totalPedidosHoje: pedidosHoje.length,
    produtoMaisVendido,
    pedidosPorStatus,
    faturamentoPorDia,
  };
}

// --- Daily Report ---
export interface DailyReport {
  data: string;
  totalPedidos: number;
  pedidosEntregues: number;
  pedidosCancelados: number;
  pedidosPendentes: number;
  pedidosEmProducao: number;
  faturamento: number;
  ticketMedio: number;
  pedidos: Pedido[];
  itensMaisVendidos: { nome: string; quantidade: number; receita: number }[];
  formaPagamentoBreakdown: Record<string, { count: number; total: number }>;
}

export function getDailyReport(date: string): DailyReport {
  const pedidos = getPedidos().filter(p => p.data === date);
  const ativos = pedidos.filter(p => p.status !== 'Cancelado');
  const faturamento = ativos.reduce((s, p) => s + p.total, 0);
  
  const itemCount: Record<string, { nome: string; quantidade: number; receita: number }> = {};
  ativos.forEach(p => {
    p.itens.forEach(i => {
      if (!itemCount[i.item_id]) {
        itemCount[i.item_id] = { nome: i.item_nome, quantidade: 0, receita: 0 };
      }
      itemCount[i.item_id].quantidade += i.quantidade;
      itemCount[i.item_id].receita += i.subtotal;
    });
  });

  const formaPagamentoBreakdown: Record<string, { count: number; total: number }> = {};
  ativos.forEach(p => {
    if (!formaPagamentoBreakdown[p.forma_pagamento]) {
      formaPagamentoBreakdown[p.forma_pagamento] = { count: 0, total: 0 };
    }
    formaPagamentoBreakdown[p.forma_pagamento].count++;
    formaPagamentoBreakdown[p.forma_pagamento].total += p.total;
  });

  return {
    data: date,
    totalPedidos: pedidos.length,
    pedidosEntregues: pedidos.filter(p => p.status === 'Entregue').length,
    pedidosCancelados: pedidos.filter(p => p.status === 'Cancelado').length,
    pedidosPendentes: pedidos.filter(p => p.status === 'Pendente').length,
    pedidosEmProducao: pedidos.filter(p => p.status === 'Em Produção').length,
    faturamento,
    ticketMedio: ativos.length > 0 ? faturamento / ativos.length : 0,
    pedidos: pedidos.sort((a, b) => a.hora.localeCompare(b.hora)),
    itensMaisVendidos: Object.values(itemCount).sort((a, b) => b.quantidade - a.quantidade),
    formaPagamentoBreakdown,
  };
}

export function getAvailableDates(): string[] {
  const pedidos = getPedidos();
  const dates = new Set(pedidos.map(p => p.data));
  return Array.from(dates).sort((a, b) => b.localeCompare(a));
}

// --- Theme ---
export function getTheme(): 'dark' | 'light' {
  return (localStorage.getItem(KEYS.THEME) as 'dark' | 'light') || 'dark';
}

export function setTheme(theme: 'dark' | 'light') {
  localStorage.setItem(KEYS.THEME, theme);
}

// --- Cover Image ---
export function getCoverImage(): string | null {
  return localStorage.getItem(KEYS.COVER) || null;
}

export function setCoverImage(dataUrl: string) {
  localStorage.setItem(KEYS.COVER, dataUrl);
}

export function removeCoverImage() {
  localStorage.removeItem(KEYS.COVER);
}

// --- Export loyalty threshold for UI references ---
export const LOYALTY_MIN_VALUE = LOYALTY_THRESHOLD;
