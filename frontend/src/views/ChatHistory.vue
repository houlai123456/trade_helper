<template>
  <div class="chat-history-page">
    <el-card class="header-card">
      <div class="header-content">
        <h2>对话历史</h2>
        <el-input
          v-model="searchKeyword"
          placeholder="搜索对话内容..."
          :prefix-icon="Search"
          clearable
          style="width: 300px"
          @input="handleSearch"
        />
      </div>
    </el-card>

    <div class="content-layout">
      <!-- 左侧会话列表 -->
      <el-card class="session-list-card">
        <template #header>
          <div class="card-header">
            <span>会话列表 ({{ sessions.length }})</span>
            <el-button type="primary" size="small" :icon="Plus" @click="handleCreateSession">
              新建会话
            </el-button>
          </div>
        </template>

        <div v-loading="loading" class="session-list">
          <div
            v-for="session in sessions"
            :key="session.sessionId"
            :class="['session-item', { active: currentSessionId === session.sessionId }]"
            @click="handleSelectSession(session.sessionId)"
          >
            <div class="session-header">
              <span class="session-title">{{ session.title || '未命名会话' }}</span>
              <el-button
                type="danger"
                size="small"
                text
                :icon="Delete"
                @click.stop="handleDeleteSession(session.sessionId)"
              />
            </div>
            <div class="session-meta">
              <el-tag v-if="session.stockCode" size="small" type="info">{{ session.stockCode }}</el-tag>
              <span class="session-time">{{ formatTime(session.createTime) }}</span>
            </div>
            <div class="session-stats">
              <span>{{ session.messageCount || 0 }} 条消息</span>
            </div>
          </div>

          <el-empty v-if="sessions.length === 0" description="暂无对话历史" />
        </div>
      </el-card>

      <!-- 右侧消息详情 -->
      <el-card class="messages-card">
        <template #header>
          <div class="card-header">
            <span v-if="currentSession">{{ currentSession.title || '未命名会话' }}</span>
            <span v-else>选择一个会话查看消息</span>
          </div>
        </template>

        <div v-loading="messagesLoading" class="messages-content">
          <div v-if="messages.length > 0" class="messages-list">
            <div
              v-for="(msg, index) in messages"
              :key="index"
              :class="['message-item', `message-${msg.role}`]"
            >
              <div class="message-avatar">
                {{ msg.role === 'user' ? '我' : 'AI' }}
              </div>
              <div class="message-body">
                <div class="message-header">
                  <span class="message-role">{{ msg.role === 'user' ? '用户' : '助手' }}</span>
                  <span class="message-time">{{ formatTime(msg.createTime) }}</span>
                </div>
                <div class="message-content">{{ msg.content }}</div>
                <div v-if="msg.agentType" class="message-footer">
                  <el-tag size="small">{{ msg.agentType }}</el-tag>
                  <span v-if="msg.tokenCount" class="token-count">{{ msg.tokenCount }} tokens</span>
                </div>
              </div>
            </div>
          </div>

          <el-empty v-else-if="currentSessionId" description="该会话暂无消息" />
          <el-empty v-else description="请从左侧选择一个会话" />
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Plus, Delete } from '@element-plus/icons-vue'
import {
  getSessions,
  searchSessions,
  getSessionMessages,
  createSession,
  deleteSession
} from '@/api/chat-history'

const sessions = ref([])
const messages = ref([])
const currentSessionId = ref(null)
const currentSession = ref(null)
const searchKeyword = ref('')
const loading = ref(false)
const messagesLoading = ref(false)

onMounted(() => {
  loadSessions()
})

// 加载会话列表
const loadSessions = async () => {
  loading.value = true
  try {
    const res = await getSessions()
    sessions.value = res.data || []
  } catch (error) {
    ElMessage.error('加载会话列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索会话
const handleSearch = async () => {
  if (!searchKeyword.value.trim()) {
    loadSessions()
    return
  }

  loading.value = true
  try {
    const res = await searchSessions(searchKeyword.value)
    sessions.value = res.data || []
  } catch (error) {
    ElMessage.error('搜索失败')
  } finally {
    loading.value = false
  }
}

// 选择会话
const handleSelectSession = async (sessionId) => {
  currentSessionId.value = sessionId
  currentSession.value = sessions.value.find(s => s.sessionId === sessionId)

  messagesLoading.value = true
  try {
    const res = await getSessionMessages(sessionId)
    messages.value = res.data || []
  } catch (error) {
    ElMessage.error('加载消息失败')
  } finally {
    messagesLoading.value = false
  }
}

// 创建新会话
const handleCreateSession = async () => {
  ElMessageBox.prompt('请输入会话标题', '新建会话', {
    confirmButtonText: '创建',
    cancelButtonText: '取消',
    inputPlaceholder: '例如：茅台分析'
  }).then(async ({ value }) => {
    try {
      const res = await createSession(value || null, null)
      ElMessage.success('创建成功')
      loadSessions()
      if (res.data?.sessionId) {
        handleSelectSession(res.data.sessionId)
      }
    } catch (error) {
      ElMessage.error('创建失败')
    }
  }).catch(() => {})
}

// 删除会话
const handleDeleteSession = async (sessionId) => {
  ElMessageBox.confirm('确定删除该会话吗？删除后无法恢复。', '确认删除', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteSession(sessionId)
      ElMessage.success('删除成功')
      if (currentSessionId.value === sessionId) {
        currentSessionId.value = null
        currentSession.value = null
        messages.value = []
      }
      loadSessions()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time)
  const now = new Date()
  const diff = now - date

  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`

  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
.chat-history-page {
  padding: 20px;
  height: calc(100vh - 60px);
  overflow: auto;
}

.header-card {
  margin-bottom: 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-content h2 {
  margin: 0;
  font-size: 24px;
}

.content-layout {
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 20px;
  height: calc(100% - 120px);
}

.session-list-card,
.messages-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}

.session-list {
  overflow-y: auto;
  flex: 1;
}

.session-item {
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  margin-bottom: 8px;
  border: 1px solid #e4e7ed;
  transition: all 0.3s;
}

.session-item:hover {
  background: #f5f7fa;
  border-color: #409eff;
}

.session-item.active {
  background: #ecf5ff;
  border-color: #409eff;
}

.session-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.session-title {
  font-weight: 600;
  font-size: 14px;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.session-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.session-time {
  font-size: 12px;
  color: #909399;
}

.session-stats {
  font-size: 12px;
  color: #606266;
}

.messages-content {
  overflow-y: auto;
  flex: 1;
  padding: 16px;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  display: flex;
  gap: 12px;
}

.message-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  flex-shrink: 0;
}

.message-user .message-avatar {
  background: #409eff;
  color: white;
}

.message-assistant .message-avatar {
  background: #67c23a;
  color: white;
}

.message-body {
  flex: 1;
  max-width: calc(100% - 52px);
}

.message-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.message-role {
  font-weight: 600;
  font-size: 14px;
}

.message-time {
  font-size: 12px;
  color: #909399;
}

.message-content {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 8px;
  line-height: 1.6;
  word-wrap: break-word;
  white-space: pre-wrap;
}

.message-user .message-content {
  background: #ecf5ff;
}

.message-footer {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
}

.token-count {
  color: #909399;
}
</style>
