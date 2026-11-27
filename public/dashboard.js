const tokenKey = 'teleconnect_access_token';
const userKey = 'teleconnect_user';
const token = sessionStorage.getItem(tokenKey);
const shell = document.querySelector('.app-shell');
const listEl = document.querySelector('#conversation-list');
const messageList = document.querySelector('#messages');
const messageInput = document.querySelector('#message-input');
const modal = document.querySelector('#new-chat-modal');
let currentUser = null;
let conversations = [];
let activeConversation = null;
let activeFilter = 'all';
let socket = null;
let toastTimer;
let searchTimer;

function initials(value = '') {
  return value.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || '?';
}

function colorFor(value = '') {
  const colors = ['#7190b0', '#788cac', '#6d9a9e', '#9b82a6', '#b18577', '#7f9a7d', '#7f8bb0'];
  let sum = 0;
  for (const character of value) sum = (sum * 31 + character.charCodeAt(0)) >>> 0;
  return colors[sum % colors.length];
}

function notify(message, kind = '') {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.className = `toast ${kind}`;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => null);
  if (response.status === 401) {
    sessionStorage.removeItem(tokenKey);
    sessionStorage.removeItem(userKey);
    window.location.replace('/');
    throw new Error('Your session expired. Please sign in again.');
  }
  if (!response.ok) {
    const detail = Array.isArray(body?.message) ? body.message.join(' ') : body?.message;
    throw new Error(detail || 'Something went wrong. Please try again.');
  }
  return body;
}

function conversationPartner(conversation) {
  if (conversation.conversationType === 'group') return null;
  const member = conversation.members?.find((entry) => entry.userId !== currentUser.userId && entry.user?.userId !== currentUser.userId);
  return member?.user ?? null;
}

function conversationTitle(conversation) {
  if (conversation.conversationType === 'group') return conversation.conversationName || 'Group conversation';
  const partner = conversationPartner(conversation);
  return partner ? `${partner.firstname} ${partner.lastname}`.trim() || partner.username : 'Private conversation';
}

function conversationSubtitle(conversation) {
  if (conversation.conversationType === 'group') return `${conversation.members?.length ?? 0} members`;
  const partner = conversationPartner(conversation);
  return partner ? `@${partner.username}` : 'Private chat';
}

function conversationAvatarTarget(conversation) {
  const partner = conversationPartner(conversation);
  return conversation.conversationType === 'group'
    ? conversation.conversationName || `group-${conversation.conversationId}`
    : partner?.username || conversationTitle(conversation);
}

function initialsAvatar(target, className = 'avatar') {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = initials(target);
  node.style.background = colorFor(target);
  return node;
}

function lastMessage(conversation) {
  return conversation.lastMessage ?? null;
}

function renderConversationList() {
  const query = document.querySelector('#chat-search').value.trim().toLowerCase();
  const visible = conversations.filter((conversation) => {
    const filterMatch = activeFilter === 'all' || conversation.conversationType === activeFilter;
    const searchMatch = !query || `${conversationTitle(conversation)} ${conversationSubtitle(conversation)}`.toLowerCase().includes(query);
    return filterMatch && searchMatch;
  });
  document.querySelector('#chat-count').textContent = visible.length ? String(visible.length).padStart(2, '0') : '';
  listEl.replaceChildren();
  document.querySelector('#list-loading').classList.add('hidden');
  document.querySelector('#list-empty').classList.toggle('hidden', conversations.length !== 0 || query !== '');
  if (!conversations.length) return;
  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'sidebar-loading';
    empty.textContent = 'No chats match your search.';
    listEl.append(empty);
    return;
  }
  for (const conversation of visible) {
    const button = document.createElement('button');
    button.className = `chat-item${activeConversation?.conversationId === conversation.conversationId ? ' selected' : ''}`;
    button.type = 'button';
    button.addEventListener('click', () => openConversation(conversation));
    button.append(initialsAvatar(conversationAvatarTarget(conversation)));

    const copy = document.createElement('span');
    copy.className = 'chat-item-copy';
    const top = document.createElement('span');
    top.className = 'chat-item-top';
    const name = document.createElement('span');
    name.className = 'chat-name';
    name.textContent = conversationTitle(conversation);
    top.append(name);
    const bottom = document.createElement('span');
    bottom.className = 'chat-item-bottom';
    const preview = document.createElement('span');
    preview.className = 'chat-preview';
    preview.textContent = lastMessage(conversation)?.messageContent || conversationSubtitle(conversation);
    bottom.append(preview);
    copy.append(top, bottom);
    button.append(copy);
    listEl.append(button);
  }
}

async function loadConversations() {
  document.querySelector('#list-loading').classList.remove('hidden');
  try {
    conversations = await api('/api/conversations');
    conversations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    renderConversationList();
  } catch (error) {
    document.querySelector('#list-loading').classList.add('hidden');
    notify(error.message, 'error');
  }
}

function messageStatus(message) {
  if (message.senderId !== currentUser.userId) return null;
  const states = message.statuses?.map((status) => status.status) ?? [];
  if (states.includes('read')) return { state: 'seen', text: '✓✓', label: 'Seen' };
  if (states.includes('delivered')) return { state: 'delivered', text: '✓✓', label: 'Delivered' };
  return { state: 'sent', text: '✓', label: 'Sent' };
}

function appendMessage(message, { scroll = true } = {}) {
  if (messageList.querySelector(`[data-message-id="${message.messageId}"]`)) return;
  const mine = message.senderId === currentUser.userId;
  const row = document.createElement('article');
  row.className = `message-row${mine ? ' mine' : ''}`;
  row.dataset.messageId = String(message.messageId);
  if (!mine && activeConversation?.conversationType === 'group') {
    const sender = document.createElement('span');
    sender.className = 'message-sender';
    sender.textContent = message.sender?.firstname || message.sender?.username || '';
    row.append(sender);
  }
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  bubble.textContent = message.messageContent;
  const meta = document.createElement('div');
  meta.className = 'message-meta';
  const time = document.createElement('time');
  time.textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(message.sentAt));
  meta.append(time);
  const ticks = messageStatus(message);
  if (ticks) {
    const tickNode = document.createElement('span');
    tickNode.className = 'message-ticks';
    tickNode.textContent = ticks.text;
    tickNode.dataset.status = ticks.state;
    tickNode.title = ticks.label;
    tickNode.setAttribute('aria-label', ticks.label);
    if (ticks.state === 'seen') tickNode.classList.add('seen');
    meta.append(tickNode);
  }
  bubble.append(meta);
  row.append(bubble);
  messageList.append(row);
  if (scroll) document.querySelector('#message-scroll').scrollTop = document.querySelector('#message-scroll').scrollHeight;
}

function updateMessageStatus(status) {
  if (!status || !['delivered', 'read'].includes(status.status)) return;
  const row = messageList.querySelector(`[data-message-id="${status.messageId}"]`);
  const ticks = row?.querySelector('.message-ticks');
  if (!ticks || ticks.dataset.status === 'seen') return;
  const seen = status.status === 'read';
  ticks.textContent = '✓✓';
  ticks.dataset.status = seen ? 'seen' : 'delivered';
  ticks.title = seen ? 'Seen' : 'Delivered';
  ticks.setAttribute('aria-label', seen ? 'Seen' : 'Delivered');
  ticks.classList.toggle('seen', seen);
}

function setConversationDetails(conversation) {
  const title = conversationTitle(conversation);
  const subtitle = conversationSubtitle(conversation);
  const target = conversationAvatarTarget(conversation);
  const headerAvatar = document.querySelector('#header-avatar');
  headerAvatar.textContent = initials(target);
  headerAvatar.style.background = colorFor(target);
  document.querySelector('#header-name').textContent = title;
  document.querySelector('#header-detail').textContent = subtitle;
  const detailsAvatar = document.querySelector('#details-avatar');
  detailsAvatar.textContent = initials(target);
  detailsAvatar.style.background = colorFor(target);
  document.querySelector('#details-name').textContent = title;
  document.querySelector('#details-username').textContent = conversation.conversationType === 'group' ? 'Group conversation' : subtitle;
  document.querySelector('#details-type').textContent = conversation.conversationType === 'group' ? 'Group chat' : 'Personal chat';
  document.querySelector('#details-members').textContent = `${conversation.members?.length ?? 0} ${conversation.members?.length === 1 ? 'person' : 'people'}`;
}

function markVisibleMessagesRead(messages) {
  if (!socket?.connected) return;
  for (const message of messages) {
    if (message.senderId === currentUser.userId) continue;
    const status = message.statuses?.find((item) => item.userId === currentUser.userId)?.status;
    if (status === 'sent') socket.emit('message_delivered', { messageId: message.messageId });
    if (status !== 'read') socket.emit('message_read', { messageId: message.messageId });
  }
}

async function openConversation(conversation) {
  if (activeConversation && socket?.connected) socket.emit('leave_conversation', { conversationId: activeConversation.conversationId });
  activeConversation = conversation;
  renderConversationList();
  setConversationDetails(conversation);
  messageList.replaceChildren();
  document.querySelector('#welcome-state').classList.add('hidden');
  document.querySelector('#conversation-view').classList.remove('hidden');
  shell.classList.add('chat-open');
  document.querySelector('#message-date span').textContent = 'Conversation history';
  document.querySelector('#message-scroll').scrollTop = 0;
  if (socket?.connected) socket.emit('join_conversation', { conversationId: conversation.conversationId });
  try {
    const messages = await api(`/api/messages/conversation/${conversation.conversationId}`);
    if (activeConversation?.conversationId !== conversation.conversationId) return;
    for (const message of messages) appendMessage(message, { scroll: false });
    document.querySelector('#message-scroll').scrollTop = document.querySelector('#message-scroll').scrollHeight;
    markVisibleMessagesRead(messages);
  } catch (error) {
    notify(error.message, 'error');
  }
  messageInput.focus();
}

function connectSocket() {
  if (typeof window.io !== 'function') return;
  socket = window.io('/messages', { auth: { token }, transports: ['websocket', 'polling'] });
  socket.on('connect', () => {
    if (activeConversation) socket.emit('join_conversation', { conversationId: activeConversation.conversationId });
  });
  socket.on('receive_message', (message) => {
    if (activeConversation?.conversationId === message.conversationId) {
      appendMessage(message);
      if (message.senderId !== currentUser.userId) socket.emit('message_delivered', { messageId: message.messageId });
    }
    const conversation = conversations.find((item) => item.conversationId === message.conversationId);
    if (conversation) {
      conversation.lastMessage = message;
      conversations = [conversation, ...conversations.filter((item) => item.conversationId !== message.conversationId)];
      renderConversationList();
    }
  });
  socket.on('message_delivered', updateMessageStatus);
  socket.on('message_read', updateMessageStatus);
  socket.on('connect_error', () => {
    if (socket.active) notify('Live connection could not be established. You can still send messages.', 'error');
  });
}

async function sendMessage(event) {
  event.preventDefault();
  const messageContent = messageInput.value.trim();
  if (!messageContent || !activeConversation) return;
  const payload = { conversationId: activeConversation.conversationId, messageContent, messageType: 'text' };
  const conversationId = activeConversation.conversationId;
  const attemptedAt = Date.now();
  messageInput.value = '';
  messageInput.style.height = '37px';
  if (socket?.connected) {
    socket.timeout(5000).emit('send_message', payload, async (error, result) => {
      if (error) {
        try {
          const history = await api(`/api/messages/conversation/${conversationId}`);
          const alreadySent = history.find((message) => message.messageContent === messageContent
            && message.senderId === currentUser.userId && new Date(message.sentAt).getTime() >= attemptedAt - 1000);
          if (alreadySent) {
            if (activeConversation?.conversationId === conversationId) appendMessage(alreadySent);
            return;
          }
          const sent = await api('/api/messages', { method: 'POST', body: JSON.stringify(payload) });
          if (activeConversation?.conversationId === conversationId) appendMessage(sent);
        } catch (sendError) {
          messageInput.value = messageContent;
          notify(`Could not send message: ${sendError.message}`, 'error');
        }
        return;
      }
      if (result?.error) {
        messageInput.value = messageContent;
        notify(result.error, 'error');
        return;
      }
      if (result?.message && activeConversation?.conversationId === conversationId) appendMessage(result.message);
    });
    return;
  }
  try {
    const message = await api('/api/messages', { method: 'POST', body: JSON.stringify(payload) });
    appendMessage(message);
  } catch (error) {
    messageInput.value = messageContent;
    notify(error.message, 'error');
  }
}

async function searchUsers(query) {
  const results = document.querySelector('#user-results');
  const term = query.trim();
  if (term.length < 2) {
    results.innerHTML = '<div class="user-search-hint">Type at least two letters to find people on ITalk.</div>';
    return;
  }
  results.innerHTML = '<div class="user-search-hint">Searching…</div>';
  try {
    const users = await api(`/api/users/search?q=${encodeURIComponent(term)}`);
    const matches = users.filter((user) => user.userId !== currentUser.userId);
    results.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement('div');
      empty.className = 'user-search-hint';
      empty.textContent = 'No people found. Try another name or username.';
      results.append(empty);
      return;
    }
    for (const user of matches) {
      const button = document.createElement('button');
      button.className = 'user-result';
      button.type = 'button';
      button.append(initialsAvatar(`${user.firstname} ${user.lastname}`, 'avatar'));
      const info = document.createElement('span');
      info.className = 'user-result-info';
      const name = document.createElement('span');
      name.className = 'user-result-name';
      name.textContent = `${user.firstname} ${user.lastname}`.trim();
      const handle = document.createElement('span');
      handle.className = 'user-result-handle';
      handle.textContent = `@${user.username}`;
      info.append(name, handle);
      const arrow = document.createElement('span');
      arrow.className = 'result-arrow';
      arrow.textContent = '→';
      button.append(info, arrow);
      button.addEventListener('click', () => startPrivateConversation(user));
      results.append(button);
    }
  } catch (error) {
    results.replaceChildren();
    const message = document.createElement('div');
    message.className = 'user-search-hint';
    message.textContent = error.message;
    results.append(message);
  }
}

async function startPrivateConversation(user) {
  const selectedId = user.userId ?? user.user_id ?? user.id;
  if (selectedId === undefined || selectedId === null || String(selectedId).trim() === '') {
    notify('This profile is missing its account ID. Refresh the page and try again.', 'error');
    return;
  }
  const userId = String(selectedId).trim();
  const existing = conversations.find((conversation) => conversation.conversationType === 'private'
    && conversation.members?.some((member) => member.userId === userId || member.user?.userId === userId));
  if (existing) {
    modal.close();
    await openConversation(existing);
    return;
  }
  try {
    const conversation = await api('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({ conversationType: 'private', memberIds: [userId] }),
    });
    modal.close();
    conversations.unshift(conversation);
    renderConversationList();
    await openConversation(conversation);
  } catch (error) {
    notify(error.message, 'error');
  }
}

function openNewChat() {
  document.querySelector('#user-search').value = '';
  document.querySelector('#user-results').innerHTML = '<div class="user-search-hint">Type at least two letters to find people on ITalk.</div>';
  modal.showModal();
  document.querySelector('#user-search').focus();
}

async function boot() {
  if (!token) {
    window.location.replace('/');
    return;
  }
  try {
    currentUser = await api('/api/auth/profile');
    sessionStorage.setItem(userKey, JSON.stringify(currentUser));
    document.querySelector('#sidebar-user').textContent = `${currentUser.firstname} ${currentUser.lastname}`.trim();
    document.querySelector('#rail-avatar').textContent = initials(`${currentUser.firstname} ${currentUser.lastname}`);
    await loadConversations();
    connectSocket();
  } catch (error) {
    notify(error.message, 'error');
  }
}

document.querySelector('#message-form').addEventListener('submit', sendMessage);
messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    document.querySelector('#message-form').requestSubmit();
  }
});
messageInput.addEventListener('input', () => {
  messageInput.style.height = '37px';
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 120)}px`;
});
document.querySelector('#emoji-button').addEventListener('click', () => {
  messageInput.value += ' 🙂';
  messageInput.focus();
});
document.querySelector('#chat-search').addEventListener('input', renderConversationList);
document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('.filter').forEach((item) => {
    const selected = item === button;
    item.classList.toggle('active', selected);
    item.setAttribute('aria-selected', String(selected));
  });
  renderConversationList();
}));
['#new-chat', '#rail-new-chat', '#empty-new-chat', '#welcome-new-chat'].forEach((selector) => document.querySelector(selector).addEventListener('click', openNewChat));
document.querySelector('#modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
document.querySelector('#user-search').addEventListener('input', (event) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => searchUsers(event.target.value), 250);
});
document.querySelector('#logout-button').addEventListener('click', () => {
  socket?.disconnect();
  sessionStorage.removeItem(tokenKey);
  sessionStorage.removeItem(userKey);
  window.location.replace('/');
});
document.querySelector('#profile-button').addEventListener('click', () => {
  if (currentUser) notify(`${currentUser.firstname} ${currentUser.lastname} · @${currentUser.username}`);
});
document.querySelector('#mobile-back').addEventListener('click', () => shell.classList.remove('chat-open'));
function closeDetails() {
  document.querySelector('#details-panel').classList.add('hidden');
  document.querySelector('#details-scrim').classList.add('hidden');
}
document.querySelector('#details-button').addEventListener('click', () => {
  document.querySelector('#details-panel').classList.remove('hidden');
  document.querySelector('#details-scrim').classList.remove('hidden');
});
document.querySelector('#close-details').addEventListener('click', closeDetails);
document.querySelector('#details-scrim').addEventListener('click', closeDetails);
window.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    document.querySelector('#chat-search').focus();
  }
  if (event.key === 'Escape') closeDetails();
});

boot();
