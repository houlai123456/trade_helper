import request from './request'

/**
 * 获取会话列表
 */
export function getSessions() {
  return request.get('/chat-history/sessions')
}

/**
 * 搜索会话
 */
export function searchSessions(keyword) {
  return request.get('/chat-history/sessions/search', { params: { keyword } })
}

/**
 * 获取会话历史消息
 */
export function getSessionMessages(sessionId) {
  return request.get(`/chat-history/sessions/${sessionId}/messages`)
}

/**
 * 创建新会话
 */
export function createSession(title = null, stockCode = null) {
  return request.post('/chat-history/sessions', { title, stockCode })
}

/**
 * 删除会话
 */
export function deleteSession(sessionId) {
  return request.delete(`/chat-history/sessions/${sessionId}`)
}
