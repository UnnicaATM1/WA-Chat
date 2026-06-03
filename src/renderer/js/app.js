// ── Router ────────────────────────────────────────────────────

const pages = {};
let currentPage = null;

function registerPage(name, fn) {
  pages[name] = fn;
}

async function navigate(name) {
  const content = document.getElementById('main-content');

  // Esconde BrowserView WA ao sair da aba WhatsApp
  if (currentPage === 'whatsapp' && name !== 'whatsapp') {
    window.api.wa?.hide?.().catch(() => {});
  }

  document.querySelectorAll('.nav-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.page === name);
  });

  if (!pages[name]) {
    content.innerHTML = `<div class="page-body"><p style="color:var(--text-muted)">Página "${name}" não implementada.</p></div>`;
    return;
  }

  currentPage = name;
  content.innerHTML = '';
  await pages[name](content);
}

// ── Title bar controls ─────────────────────────────────────────

document.getElementById('btn-minimize').addEventListener('click', () => window.api.window.minimize());
document.getElementById('btn-maximize').addEventListener('click', () => window.api.window.maximize());
document.getElementById('btn-close').addEventListener('click', () => window.api.window.close());

// ── Nav links ─────────────────────────────────────────────────

document.querySelectorAll('.nav-item[data-page]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    navigate(el.dataset.page);
  });
});

// ── Page: Dashboard ───────────────────────────────────────────

registerPage('dashboard', async (container) => {
  const [sessions, schedules, blocklist] = await Promise.all([
    window.api.sessions.list(),
    window.api.schedules.list(),
    window.api.blocklist.list(),
  ]);

  const pending = schedules.filter((s) => s.status === 'PENDING').length;
  const completed = schedules.filter((s) => s.status === 'COMPLETED').length;

  container.innerHTML = `
    <div class="page-header">
      <h1>Dashboard</h1>
      <p>Visão geral do WA Chat</p>
    </div>
    <div class="page-body">
      <div class="stats-grid">
        <div class="stat-card accent">
          <div class="stat-label">Contas Ativas</div>
          <div class="stat-value">${sessions.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Agendamentos Pendentes</div>
          <div class="stat-value">${pending}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Campanhas Concluídas</div>
          <div class="stat-value">${completed}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Números Bloqueados</div>
          <div class="stat-value">${blocklist.length}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--accent)"><path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>
          Próximos Agendamentos
        </div>
        ${
          pending === 0
            ? `<div class="empty-state" style="padding:24px"><p>Nenhum agendamento pendente.</p></div>`
            : `<div class="table-wrap"><table>
              <thead><tr><th>Nome</th><th>Tipo</th><th>Data</th><th>Status</th></tr></thead>
              <tbody>
                ${schedules
                  .filter((s) => s.status === 'PENDING')
                  .slice(0, 5)
                  .map(
                    (s) => `<tr>
                    <td>${s.schedule_name}</td>
                    <td>${s.type}</td>
                    <td>${s.day}/${s.month}/${s.year} ${pad(s.hour)}:${pad(s.minutes)}</td>
                    <td><span class="badge badge-warning">${s.status}</span></td>
                  </tr>`
                  )
                  .join('')}
              </tbody></table></div>`
        }
      </div>

      <div class="card">
        <div class="card-title">Como começar</div>
        <ol style="padding-left:20px; line-height:2; color:var(--text-secondary);">
          <li>Abra <strong style="color:var(--text-primary)">WhatsApp Web</strong> na barra lateral e conecte sua conta</li>
          <li>Vá em <strong style="color:var(--text-primary)">Envio Individual</strong> para criar uma campanha</li>
          <li>Importe seus contatos e configure as mensagens</li>
          <li>Inicie o envio ou agende para depois</li>
        </ol>
      </div>
    </div>
  `;
});

// ── Page: WhatsApp Web ─────────────────────────────────────────

registerPage('whatsapp', async (container) => {
  const sessions = await window.api.sessions.list();
  let activeSessionId = sessions[0]?.session_id || 'default';

  container.style.height = '100%';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.innerHTML = `
    <div style="height:100%;display:flex;flex-direction:column">
      <div class="wa-toolbar">
        <div class="wa-session-pills" id="session-pills">
          ${
            sessions.length === 0
              ? `<span style="color:var(--text-muted);font-size:12px">Nenhuma sessão — crie uma em Contas / Sessões</span>`
              : sessions.map((s, i) =>
                  `<div class="pill ${i === 0 ? 'active' : ''}" data-session="${s.session_id}">${s.session_name}</div>`
                ).join('')
          }
        </div>
        <div style="flex:1"></div>
        <span id="wpp-status" style="font-size:11px;color:var(--text-muted);margin-right:10px"></span>
        <button class="btn btn-ghost" id="btn-inject-wpp" style="padding:5px 10px;font-size:12px">⚡ Injetar WPP</button>
        <button class="btn btn-ghost" id="btn-reload-wa" style="padding:5px 10px;font-size:12px;margin-left:6px">⟳ Recarregar</button>
      </div>
      <!-- BrowserView é sobreposto aqui pelo processo principal -->
      <div id="wa-placeholder" style="flex:1;background:#111;display:flex;align-items:center;justify-content:center">
        <div style="text-align:center;color:var(--text-muted)">
          <div style="font-size:32px;margin-bottom:12px">🔄</div>
          <div>Carregando WhatsApp Web...</div>
        </div>
      </div>
    </div>
  `;

  const statusEl = document.getElementById('wpp-status');
  function setStatus(text, color = 'var(--text-muted)') {
    if (statusEl) { statusEl.textContent = text; statusEl.style.color = color; }
  }

  // Mede a posição exata do placeholder para passar ao processo principal
  function getPlaceholderBounds() {
    const el = document.getElementById('wa-placeholder');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  }

  // Pequeno delay para o DOM renderizar antes de medir
  await new Promise(res => setTimeout(res, 50));
  const bounds = getPlaceholderBounds();
  await window.api.wa.show(activeSessionId, bounds);
  window.waEngine.setSession(activeSessionId);
  setStatus('● WA carregando...', 'var(--warning)');

  // Troca de sessão
  document.querySelectorAll('.pill[data-session]').forEach((pill) => {
    pill.addEventListener('click', async () => {
      document.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeSessionId = pill.dataset.session;
      await window.api.wa.show(activeSessionId, getPlaceholderBounds());
      window.waEngine.setSession(activeSessionId);
      setStatus('● WA carregando...', 'var(--warning)');
    });
  });

  document.getElementById('btn-inject-wpp')?.addEventListener('click', async () => {
    setStatus('Injetando WPP...', 'var(--warning)');
    const ok = await window.waEngine.inject();
    setStatus(ok ? '● WPP ativo' : '✕ WPP falhou', ok ? 'var(--accent)' : 'var(--danger)');
  });

  document.getElementById('btn-reload-wa')?.addEventListener('click', async () => {
    window.waEngine.isInjected = false;
    await window.api.wa.reload(activeSessionId);
    setStatus('● Recarregando...', 'var(--warning)');
  });
});

// Esconde o BrowserView ao sair da página WA
const _origNavigate = navigate;
window._navigateWithWaHide = async function(name) {
  if (name !== 'whatsapp') await window.api.wa?.hide?.().catch(() => {});
  return _origNavigate(name);
};

// ── Page: Sessions ─────────────────────────────────────────────

registerPage('sessions', async (container) => {
  const render = async () => {
    const sessions = await window.api.sessions.list();
    container.innerHTML = `
      <div class="page-header">
        <h1>Contas / Sessões</h1>
        <p>Gerencie as contas do WhatsApp conectadas</p>
      </div>
      <div class="page-body">
        <div class="action-bar">
          <div></div>
          <button class="btn btn-primary" id="btn-add-session">+ Nova Conta</button>
        </div>
        <div class="card">
          ${
            sessions.length === 0
              ? `<div class="empty-state"><p>Nenhuma conta adicionada ainda.</p></div>`
              : `<div class="table-wrap"><table>
                <thead><tr><th>Nome</th><th>ID da Sessão</th><th>Padrão</th><th class="td-action">Ações</th></tr></thead>
                <tbody>
                  ${sessions
                    .map(
                      (s) => `<tr>
                      <td>${s.session_name}</td>
                      <td style="font-family:monospace;font-size:11px;color:var(--text-muted)">${s.session_id}</td>
                      <td>${s.is_default ? '<span class="badge badge-success">Padrão</span>' : '—'}</td>
                      <td class="td-action">
                        <button class="btn btn-danger btn-del-session" data-id="${s.id}" style="padding:4px 10px;font-size:12px">Excluir</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody></table></div>`
          }
        </div>
      </div>
    `;

    document.getElementById('btn-add-session')?.addEventListener('click', async () => {
      const name = prompt('Nome da conta (ex: Conta Principal):');
      if (!name?.trim()) return;
      await window.api.sessions.create(name.trim());
      render();
    });

    document.querySelectorAll('.btn-del-session').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Excluir esta sessão?')) return;
        await window.api.sessions.delete(Number(btn.dataset.id));
        render();
      });
    });
  };

  await render();
});

// ── Page: Block List ───────────────────────────────────────────

registerPage('blocklist', async (container) => {
  const render = async () => {
    const list = await window.api.blocklist.list();
    container.innerHTML = `
      <div class="page-header">
        <h1>Block List</h1>
        <p>Números nesta lista nunca receberão mensagens</p>
      </div>
      <div class="page-body">
        <div class="card">
          <div class="card-title">Adicionar Número</div>
          <div style="display:flex;gap:10px">
            <input class="form-input" id="input-block-number" placeholder="5511999990000 (sem + ou espaços)" style="flex:1" />
            <button class="btn btn-primary" id="btn-add-block">Adicionar</button>
          </div>
        </div>
        <div class="card">
          <div class="card-title">Lista de Bloqueados (${list.length})</div>
          ${
            list.length === 0
              ? `<div class="empty-state"><p>Nenhum número bloqueado.</p></div>`
              : `<div class="table-wrap"><table>
                <thead><tr><th>#</th><th>Número</th><th>Adicionado em</th><th class="td-action">Ações</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (entry) => `<tr>
                      <td style="color:var(--text-muted)">${entry.id}</td>
                      <td style="font-family:monospace">${entry.number}</td>
                      <td style="color:var(--text-muted)">${entry.created_at}</td>
                      <td class="td-action">
                        <button class="btn btn-danger btn-del-block" data-id="${entry.id}" style="padding:4px 10px;font-size:12px">Remover</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody></table></div>`
          }
        </div>
      </div>
    `;

    document.getElementById('btn-add-block')?.addEventListener('click', async () => {
      const val = document.getElementById('input-block-number')?.value?.trim();
      if (!val) return;
      await window.api.blocklist.add(val);
      render();
    });

    document.querySelectorAll('.btn-del-block').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await window.api.blocklist.remove(Number(btn.dataset.id));
        render();
      });
    });
  };

  await render();
});

// ── Page: Auto-Reply ───────────────────────────────────────────

registerPage('autoreply', async (container) => {
  const render = async () => {
    const rules = await window.api.autoreply.list();
    container.innerHTML = `
      <div class="page-header">
        <h1>Auto-Reply Bot</h1>
        <p>Configure respostas automáticas por palavra-chave</p>
      </div>
      <div class="page-body">
        <div class="card">
          <div class="card-title">Nova Regra</div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Gatilho (palavra-chave)</label>
              <input class="form-input" id="ar-trigger" placeholder="Ex: oi, olá, preço..." />
            </div>
            <div class="form-group">
              <label class="form-label">Resposta automática</label>
              <input class="form-input" id="ar-response" placeholder="Ex: Olá! Como posso ajudar?" />
            </div>
          </div>
          <button class="btn btn-primary" id="btn-add-rule">Adicionar Regra</button>
        </div>
        <div class="card">
          <div class="card-title">Regras Ativas (${rules.length})</div>
          ${
            rules.length === 0
              ? `<div class="empty-state"><p>Nenhuma regra configurada.</p></div>`
              : `<div class="table-wrap"><table>
                <thead><tr><th>Gatilho</th><th>Resposta</th><th>Status</th><th class="td-action">Ações</th></tr></thead>
                <tbody>
                  ${rules
                    .map(
                      (r) => `<tr>
                      <td><code style="background:rgba(255,255,255,0.06);padding:2px 6px;border-radius:3px;font-size:12px">${r.trigger_word}</code></td>
                      <td>${r.response}</td>
                      <td>${r.is_active ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
                      <td class="td-action">
                        <button class="btn btn-danger btn-del-rule" data-id="${r.id}" style="padding:4px 10px;font-size:12px">Excluir</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody></table></div>`
          }
        </div>
      </div>
    `;

    document.getElementById('btn-add-rule')?.addEventListener('click', async () => {
      const trigger = document.getElementById('ar-trigger')?.value?.trim();
      const response = document.getElementById('ar-response')?.value?.trim();
      if (!trigger || !response) return alert('Preencha gatilho e resposta.');
      await window.api.autoreply.create({ trigger, response });
      render();
    });

    document.querySelectorAll('.btn-del-rule').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await window.api.autoreply.delete(Number(btn.dataset.id));
        render();
      });
    });
  };

  await render();
});

// ── Page: Agendamentos ─────────────────────────────────────────

registerPage('schedules', async (container) => {
  const render = async () => {
    const schedules = await window.api.schedules.list();
    const statusBadge = (s) => {
      const map = { PENDING: 'warning', RUNNING: 'info', COMPLETED: 'success', MISSED: 'danger' };
      return `<span class="badge badge-${map[s] || 'muted'}">${s}</span>`;
    };

    container.innerHTML = `
      <div class="page-header">
        <h1>Agendamentos</h1>
        <p>Campanhas programadas para execução futura</p>
      </div>
      <div class="page-body">
        <div class="card">
          ${
            schedules.length === 0
              ? `<div class="empty-state"><p>Nenhum agendamento criado. Crie campanhas em Envio Individual ou em Grupos.</p></div>`
              : `<div class="table-wrap"><table>
                <thead><tr><th>Nome</th><th>Tipo</th><th>Data</th><th>Status</th><th class="td-action">Ações</th></tr></thead>
                <tbody>
                  ${schedules
                    .map(
                      (s) => `<tr>
                      <td>${s.schedule_name}</td>
                      <td><span class="badge badge-info">${s.type}</span></td>
                      <td>${s.day}/${s.month}/${s.year} ${pad(s.hour)}:${pad(s.minutes)}</td>
                      <td>${statusBadge(s.status)}</td>
                      <td class="td-action">
                        <button class="btn btn-danger btn-del-sched" data-id="${s.id}" style="padding:4px 10px;font-size:12px">Excluir</button>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody></table></div>`
          }
        </div>
      </div>
    `;

    document.querySelectorAll('.btn-del-sched').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Excluir este agendamento?')) return;
        await window.api.schedules.delete(btn.dataset.id);
        render();
      });
    });
  };

  await render();
});

// ── Page: Single Sender ────────────────────────────────────────

registerPage('single-sender', async (container) => {
  const settings = await window.api.settings.get();

  container.innerHTML = `
    <div class="page-header">
      <h1>Envio Individual</h1>
      <p>Envie mensagens para uma lista de contatos</p>
    </div>
    <div class="sender-layout">
      <div class="sender-main">
        <div class="card">
          <div class="card-title">Configurações da Campanha</div>
          <div class="form-group">
            <label class="form-label">Nome da Campanha</label>
            <input class="form-input" id="camp-name" placeholder="Ex: Promoção Junho 2026" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Delay mínimo entre envios (seg)</label>
              <input class="form-input" id="delay-from" type="number" value="3" min="1" />
            </div>
            <div class="form-group">
              <label class="form-label">Delay máximo entre envios (seg)</label>
              <input class="form-input" id="delay-to" type="number" value="8" min="1" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">
              <input type="checkbox" id="safe-mode" style="margin-right:6px" />
              Safe Mode (enviar apenas para contatos com chat existente)
            </label>
          </div>
        </div>

        <div class="card">
          <div class="card-title">Lista de Contatos</div>
          <p style="color:var(--text-secondary);font-size:12px;margin-bottom:10px">
            Um contato por linha. Formatos aceitos:<br>
            <code style="font-size:11px;opacity:.7">5511999990000</code> &nbsp;|&nbsp;
            <code style="font-size:11px;opacity:.7">5511999990000, João</code> &nbsp;|&nbsp;
            <code style="font-size:11px;opacity:.7">5511999990000, João, São Paulo</code>
          </p>
          <textarea class="form-textarea" id="contacts-input" style="min-height:140px"
            placeholder="5511999990000&#10;5511888880000, João&#10;5511777770000, Maria, Rio de Janeiro"></textarea>
          <div style="margin-top:8px">
            <span id="contact-count" style="color:var(--text-muted);font-size:12px">0 contatos</span>
          </div>
        </div>

        <div style="padding:10px 0 4px;font-size:12px;color:var(--text-secondary);display:flex;align-items:center;gap:8px">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="var(--info)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          A cada contato, <strong style="color:var(--text-primary)">uma mensagem aleatória</strong> é escolhida entre as preenchidas abaixo.
        </div>

        <div class="msg-slot" style="border-color:var(--accent)">
          <div class="msg-slot-header" style="background:var(--accent-glow)">
            <span style="color:var(--accent)">Mensagem 1</span>
            <span style="color:var(--accent);font-size:11px;font-weight:600">OBRIGATÓRIA</span>
          </div>
          <div class="msg-slot-body">
            <textarea class="form-textarea" id="msg-1"
              placeholder="Mensagem principal... Use {{nome}}, {{RANDOM}} para personalizar"
              style="min-height:70px"></textarea>
          </div>
        </div>

        ${[2, 3, 4, 5]
          .map(
            (i) => `
          <div class="msg-slot">
            <div class="msg-slot-header">
              <span>Variação ${i}</span>
              <span style="color:var(--text-muted);font-weight:400;font-size:11px">opcional — deixe vazio para não usar</span>
            </div>
            <div class="msg-slot-body">
              <textarea class="form-textarea" id="msg-${i}"
                placeholder="Variação ${i}... Use {{nome}}, {{RANDOM}} para personalizar"
                style="min-height:70px"></textarea>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="sender-side">
        <div class="card" style="position:sticky;top:0">
          <div class="card-title">Controles</div>

          <div id="wpp-check" style="margin-bottom:12px;padding:8px;background:rgba(255,165,2,0.08);border:1px solid rgba(255,165,2,0.2);border-radius:6px;font-size:12px;color:var(--warning)">
            ⚠️ Abra o <strong>WhatsApp Web</strong> no menu lateral e conecte a conta antes de iniciar.
          </div>

          <button class="btn btn-primary" id="btn-start-campaign" style="width:100%;justify-content:center;padding:10px">
            ▶ Iniciar Envio
          </button>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button class="btn btn-ghost" id="btn-pause-campaign" style="flex:1;justify-content:center" disabled>⏸ Pausar</button>
            <button class="btn btn-danger" id="btn-stop-campaign" style="flex:1;justify-content:center" disabled>⏹ Parar</button>
          </div>

          <div class="divider"></div>

          <!-- Progress -->
          <div id="progress-box" style="display:none">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px">
              <span style="font-size:12px;color:var(--text-secondary)">Progresso</span>
              <span id="progress-text" style="font-size:12px;font-weight:600;color:var(--text-primary)">0 / 0</span>
            </div>
            <div style="background:var(--bg-primary);border-radius:4px;height:6px;overflow:hidden">
              <div id="progress-bar" style="height:100%;background:var(--accent);transition:width .3s;width:0%"></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <span id="cnt-success" class="badge badge-success">✓ 0</span>
              <span id="cnt-failed" class="badge badge-danger">✕ 0</span>
              <span id="cnt-blocked" class="badge badge-muted">⊘ 0</span>
            </div>
          </div>

          <div class="divider"></div>

          <!-- Status final -->
          <div id="campaign-final-status" style="display:none;flex-direction:column;gap:4px;padding:10px;background:var(--accent-glow);border:1px solid var(--accent);border-radius:6px;margin-bottom:10px"></div>

          <!-- Log -->
          <div style="font-size:11px;color:var(--text-secondary);margin-bottom:6px;font-weight:500">Log</div>
          <div id="campaign-log" style="
            background:var(--bg-primary);border:1px solid var(--border);border-radius:6px;
            padding:8px;height:200px;overflow-y:auto;font-size:11px;font-family:monospace;
            color:var(--text-secondary);display:flex;flex-direction:column;gap:3px"></div>

          <div class="divider"></div>
          <button class="btn btn-ghost" id="btn-schedule-campaign" style="width:100%;justify-content:center;padding:10px">
            🕐 Agendar para depois
          </button>
        </div>
      </div>
    </div>
  `;

  // ── Refs ────────────────────────────────────────────────────
  const contactsInput = document.getElementById('contacts-input');
  const contactCount = document.getElementById('contact-count');
  const logEl = document.getElementById('campaign-log');
  const progressBox = document.getElementById('progress-box');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  const cntSuccess = document.getElementById('cnt-success');
  const cntFailed = document.getElementById('cnt-failed');
  const cntBlocked = document.getElementById('cnt-blocked');

  let successN = 0, failedN = 0, blockedN = 0;

  function addLog(text, color = 'var(--text-secondary)') {
    const line = document.createElement('div');
    line.style.color = color;
    line.textContent = `[${new Date().toLocaleTimeString('pt-BR')}] ${text}`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
  }

  contactsInput?.addEventListener('input', () => {
    const lines = contactsInput.value.split('\n').filter((l) => l.trim());
    contactCount.textContent = `${lines.length} contato${lines.length !== 1 ? 's' : ''}`;
  });

  // ── Parse contacts ──────────────────────────────────────────
  function parseContacts(raw) {
    return raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(',').map((p) => p.trim());
        return {
          number: parts[0],
          name: parts[1] || '',
          city: parts[2] || '',
        };
      });
  }

  // ── Get messages ─────────────────────────────────────────────
  function getMessages() {
    return [1, 2, 3, 4, 5].map((i) => {
      const text = document.getElementById(`msg-${i}`)?.value?.trim();
      return text ? { text } : null;
    });
  }

  // ── Start ────────────────────────────────────────────────────
  document.getElementById('btn-start-campaign')?.addEventListener('click', async () => {
    const name = document.getElementById('camp-name')?.value?.trim();
    const rawContacts = contactsInput?.value?.trim();

    if (!name) return alert('Informe o nome da campanha.');
    if (!rawContacts) return alert('Adicione ao menos um contato.');
    if (!document.getElementById('msg-1')?.value?.trim()) {
      return alert('A Mensagem 1 é obrigatória.');
    }

    if (!window.waEngine.webview) {
      return alert('Abra a página "WhatsApp Web" no menu lateral, faça login e depois inicie a campanha.');
    }

    const contacts = parseContacts(rawContacts);
    const messages = getMessages();
    const blockListData = await window.api.blocklist.list();
    const blockList = blockListData.map((b) => b.number);

    successN = 0; failedN = 0; blockedN = 0;
    progressBox.style.display = 'block';
    progressBar.style.width = '0%';
    progressBar.style.background = 'var(--accent)';
    progressText.textContent = `0 / ${contacts.length}`;
    logEl.innerHTML = '';
    const finalStatus = document.getElementById('campaign-final-status');
    if (finalStatus) finalStatus.style.display = 'none';
    document.getElementById('btn-start-campaign').textContent = '▶ Iniciar Envio';
    addLog(`Iniciando campanha "${name}" com ${contacts.length} contatos...`, 'var(--accent)');

    document.getElementById('btn-start-campaign').disabled = true;
    document.getElementById('btn-pause-campaign').disabled = false;
    document.getElementById('btn-stop-campaign').disabled = false;

    const runner = window.campaignRunner;

    runner.onProgress(({ index, total, contact, status, detail }) => {
      const pct = Math.round((index / total) * 100);
      progressBar.style.width = `${pct}%`;
      progressText.textContent = `${index} / ${total}`;

      const colors = {
        success: 'var(--accent)',
        failed: 'var(--danger)',
        blocked: 'var(--text-muted)',
        safemode: 'var(--warning)',
        loggedout: 'var(--danger)',
        error: 'var(--danger)',
        info: 'var(--info)',
      };

      if (status === 'success') successN++;
      else if (status === 'failed') failedN++;
      else if (status === 'blocked') blockedN++;

      cntSuccess.textContent = `✓ ${successN}`;
      cntFailed.textContent = `✕ ${failedN}`;
      cntBlocked.textContent = `⊘ ${blockedN}`;

      addLog(`[${status.toUpperCase()}] ${detail || contact?.number || ''}`, colors[status] || 'var(--text-secondary)');
    });

    runner.onComplete((results) => {
      // Barra 100% verde
      progressBar.style.width = '100%';
      progressBar.style.background = 'var(--accent)';
      progressText.textContent = 'Concluído';

      // Badge de status final
      const statusFinal = document.getElementById('campaign-final-status');
      if (statusFinal) {
        statusFinal.style.display = 'flex';
        statusFinal.innerHTML = `
          <span style="color:var(--accent);font-size:13px;font-weight:600">✅ Campanha concluída!</span>
          <span style="color:var(--text-secondary);font-size:12px;margin-top:4px">
            ${successN} enviados &nbsp;·&nbsp; ${failedN} falhos &nbsp;·&nbsp; ${blockedN} bloqueados
          </span>`;
      }

      addLog(`✅ Concluído — ${successN} enviados, ${failedN} falhos.`, 'var(--accent)');

      document.getElementById('btn-start-campaign').disabled = false;
      document.getElementById('btn-start-campaign').textContent = '▶ Nova Campanha';
      document.getElementById('btn-pause-campaign').disabled = true;
      document.getElementById('btn-stop-campaign').disabled = true;
    });

    runner.start({
      contacts,
      messages,
      delayFrom: Number(document.getElementById('delay-from')?.value) || 3,
      delayTo: Number(document.getElementById('delay-to')?.value) || 8,
      safeMode: document.getElementById('safe-mode')?.checked || false,
      blockList,
      disableLinkPreview: settings.disableLinkPreview === 'true',
    });
  });

  // ── Pause ─────────────────────────────────────────────────────
  document.getElementById('btn-pause-campaign')?.addEventListener('click', () => {
    const runner = window.campaignRunner;
    const btn = document.getElementById('btn-pause-campaign');
    if (runner.state === 'running') {
      runner.pause();
      btn.textContent = '▶ Retomar';
      addLog('Campanha pausada.', 'var(--warning)');
    } else if (runner.state === 'paused') {
      runner.resume();
      btn.textContent = '⏸ Pausar';
      addLog('Campanha retomada.', 'var(--accent)');
    }
  });

  // ── Stop ──────────────────────────────────────────────────────
  document.getElementById('btn-stop-campaign')?.addEventListener('click', () => {
    window.campaignRunner.stop();
    addLog('Campanha interrompida pelo usuário.', 'var(--danger)');
    document.getElementById('btn-start-campaign').disabled = false;
    document.getElementById('btn-pause-campaign').disabled = true;
    document.getElementById('btn-stop-campaign').disabled = true;
  });

  // ── Schedule ──────────────────────────────────────────────────
  document.getElementById('btn-schedule-campaign')?.addEventListener('click', async () => {
    const name = document.getElementById('camp-name')?.value?.trim();
    if (!name) return alert('Informe o nome da campanha.');

    const dateStr = prompt('Data de execução (DD/MM/AAAA HH:MM):');
    if (!dateStr) return;

    const match = dateStr.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})/);
    if (!match) return alert('Formato inválido. Use DD/MM/AAAA HH:MM');

    const [, day, month, year, hour, minutes] = match;
    await window.api.schedules.create({
      schedule_name: name,
      json_string: JSON.stringify({
        contacts: contactsInput?.value,
        messages: getMessages(),
        delayFrom: Number(document.getElementById('delay-from')?.value),
        delayTo: Number(document.getElementById('delay-to')?.value),
      }),
      type: 'SINGLE',
      day: Number(day),
      month: Number(month),
      year: Number(year),
      hour: Number(hour),
      minutes: Number(minutes),
    });

    alert(`Campanha "${name}" agendada para ${dateStr}`);
    navigate('schedules');
  });
});

// ── Page: Group Sender ─────────────────────────────────────────

registerPage('group-sender', async (container) => {
  container.innerHTML = `
    <div class="page-header">
      <h1>Envio em Grupos</h1>
      <p>Envie mensagens para grupos do WhatsApp</p>
    </div>
    <div class="sender-layout">
      <div class="sender-main">
        <div class="card">
          <div class="card-title">Configurações</div>
          <div class="form-group">
            <label class="form-label">Nome da Campanha</label>
            <input class="form-input" id="grp-camp-name" placeholder="Ex: Divulgação Grupos" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Delay mínimo (seg)</label>
              <input class="form-input" type="number" value="5" min="1" />
            </div>
            <div class="form-group">
              <label class="form-label">Delay máximo (seg)</label>
              <input class="form-input" type="number" value="12" min="1" />
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-title">Grupos Alvo</div>
          <p style="color:var(--text-secondary);font-size:12px;margin-bottom:10px">Cole os IDs dos grupos (um por linha). Formato: groupId@g.us, Nome (opcional)</p>
          <textarea class="form-textarea" id="groups-input" style="min-height:120px" placeholder="120363000000000000@g.us&#10;120363111111111111@g.us, Grupo VIP"></textarea>
        </div>

        ${[1, 2, 3, 4, 5]
          .map(
            (i) => `
          <div class="msg-slot">
            <div class="msg-slot-header">
              <span>Mensagem ${i}</span>
              <span style="color:var(--text-muted);font-weight:400">Opcional</span>
            </div>
            <div class="msg-slot-body">
              <textarea class="form-textarea" placeholder="Mensagem para os grupos..."></textarea>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="sender-side">
        <div class="card" style="position:sticky;top:0">
          <div class="card-title">Iniciar</div>
          <button class="btn btn-primary" style="width:100%;justify-content:center;padding:10px">
            ▶ Enviar para Grupos
          </button>
          <div class="divider"></div>
          <button class="btn btn-ghost" style="width:100%;justify-content:center;padding:10px">
            🕐 Agendar
          </button>
        </div>
      </div>
    </div>
  `;
});

// ── Page: Settings ─────────────────────────────────────────────

registerPage('settings', async (container) => {
  const settings = await window.api.settings.get();

  container.innerHTML = `
    <div class="page-header">
      <h1>Configurações</h1>
      <p>Preferências gerais do WA Chat</p>
    </div>
    <div class="page-body">
      <div class="card">
        <div class="card-title">Motor de Automação</div>
        <div class="form-group">
          <label class="form-label">Tipo de Browser</label>
          <select class="form-select" id="browser-type">
            <option value="2" ${settings.browserType === '2' ? 'selected' : ''}>WebView2 / WPP (recomendado — multi-conta)</option>
            <option value="1" ${settings.browserType === '1' ? 'selected' : ''}>Selenium / WAPI (legado — conta única)</option>
          </select>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Envio</div>
        <div class="form-group">
          <label class="form-label">
            <input type="checkbox" id="filter-numbers" ${settings.filterNumbersBeforeSending === 'true' ? 'checked' : ''} style="margin-right:6px" />
            Validar números no WhatsApp antes de enviar
          </label>
        </div>
        <div class="form-group">
          <label class="form-label">
            <input type="checkbox" id="disable-preview" ${settings.disableLinkPreview === 'true' ? 'checked' : ''} style="margin-right:6px" />
            Desativar preview de links
          </label>
        </div>
        <div class="form-group">
          <label class="form-label">Delay de scroll Google Maps (seg)</label>
          <input class="form-input" id="scroll-delay" type="number" value="${settings.scollDelay || 4}" min="1" max="30" style="max-width:120px" />
        </div>
      </div>
      <button class="btn btn-primary" id="btn-save-settings">Salvar Configurações</button>
    </div>
  `;

  document.getElementById('btn-save-settings')?.addEventListener('click', async () => {
    await window.api.settings.save({
      browserType: document.getElementById('browser-type')?.value,
      filterNumbersBeforeSending: String(document.getElementById('filter-numbers')?.checked),
      disableLinkPreview: String(document.getElementById('disable-preview')?.checked),
      scollDelay: document.getElementById('scroll-delay')?.value,
    });
    alert('Configurações salvas!');
  });
});

// ── Helpers ────────────────────────────────────────────────────

function pad(n) {
  return String(n).padStart(2, '0');
}

// ── Scheduler listener ────────────────────────────────────────

window.api.scheduler.onFire(async (sched) => {
  console.log('[Scheduler] Disparando agendamento:', sched.schedule_name);

  try {
    const config = JSON.parse(sched.json_string);

    // Parse de contatos do formato texto
    const contacts = (config.contacts || '')
      .split('\n').map(l => l.trim()).filter(Boolean)
      .map(line => {
        const parts = line.split(',').map(p => p.trim());
        return { number: parts[0], name: parts[1] || '', city: parts[2] || '' };
      });

    const messages = (config.messages || []);
    const filledMessages = messages.filter(m => m && m.text);
    if (!filledMessages.length) {
      await window.api.scheduler.setMissed(sched.id);
      return;
    }

    // Mostra notificação no dashboard
    const content = document.getElementById('main-content');
    const notif = document.createElement('div');
    notif.style.cssText = 'position:fixed;top:50px;right:20px;z-index:9999;background:var(--bg-card);border:1px solid var(--accent);border-radius:8px;padding:14px 20px;min-width:260px;box-shadow:0 4px 20px rgba(0,0,0,.5)';
    notif.innerHTML = `
      <div style="font-size:13px;font-weight:600;color:var(--accent);margin-bottom:4px">🕐 Agendamento disparado</div>
      <div style="font-size:12px;color:var(--text-secondary)">${sched.schedule_name}</div>
      <div style="font-size:11px;color:var(--text-muted);margin-top:4px">${contacts.length} contatos</div>`;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 6000);

    // Garante que WPP está injetado
    const injected = await window.waEngine.inject();
    if (!injected) {
      await window.api.scheduler.setMissed(sched.id);
      return;
    }

    const auth = await window.waEngine.isAuthenticated().catch(() => false);
    if (!auth) {
      await window.api.scheduler.setMissed(sched.id);
      return;
    }

    // Executa a campanha
    const runner = new window.CampaignRunner();

    runner.onComplete(async () => {
      await window.api.scheduler.setCompleted(sched.id);
      console.log('[Scheduler] Agendamento concluído:', sched.schedule_name);
      // Atualiza lista de agendamentos se estiver na tela
      if (currentPage === 'schedules') navigate('schedules');
    });

    runner.start({
      contacts,
      messages: filledMessages,
      delayFrom: config.delayFrom || 3,
      delayTo:   config.delayTo   || 8,
      blockList: (await window.api.blocklist.list()).map(b => b.number),
      disableLinkPreview: false,
    });

  } catch (e) {
    console.error('[Scheduler] Erro ao disparar:', e.message);
    await window.api.scheduler.setMissed(sched.id);
  }
});

// ── Boot ───────────────────────────────────────────────────────

navigate('dashboard');
