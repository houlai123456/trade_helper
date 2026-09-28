<template>
  <el-card class="card" style="margin-top: 16px">
    <template #header>
      <div class="agent-header">
        <span>AI 分析</span>
        <el-button type="primary" size="small" @click="run" :loading="loading" :disabled="loading">
          {{ result ? '重新分析' : '一键分析' }}
        </el-button>
      </div>
    </template>

    <div v-if="!result && !loading" class="agent-placeholder">
      <el-icon :size="32" color="#c0c4cc"><Monitor /></el-icon>
      <span>点击"一键分析"，AI 将从技术面、基本面、情绪面、资金面、风险等维度综合分析</span>
    </div>

    <div v-if="loading" class="collaborating">
      <el-steps direction="vertical" :active="stepIndex" finish-status="success" process-status="process" class="agent-steps">
        <el-step v-for="(s, i) in steps" :key="i" :title="s.label" :description="s.desc" />
      </el-steps>
    </div>

    <div v-if="result" class="collaboration-result">
      <div class="analysis-card">
        <div class="analysis-header">
          <el-tag type="success" size="large" effect="dark">分析完成</el-tag>
          <span class="analysis-duration" v-if="result.totalDurationMs">耗时 {{ (result.totalDurationMs / 1000).toFixed(1) }}s</span>
        </div>
        <div class="analysis-content" v-html="renderMarkdown(result.finalAnswer)"></div>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref } from 'vue'
import { Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { agentCollaborate } from '../api/ai'
import { marked } from 'marked'

const props = defineProps({
  stockCode: { type: String, required: true },
})

const loading = ref(false)
const result = ref(null)
const stepIndex = ref(0)
const steps = [
  { label: '技术面分析', desc: '分析K线趋势、均线、MACD、量能等技术指标' },
  { label: '基本面分析', desc: '评估财务健康度、盈利能力、成长性' },
  { label: '情绪面分析', desc: '分析新闻舆情、资金流向、市场情绪' },
  { label: '风险评估', desc: '识别潜在风险，评估风险等级' },
  { label: '投资建议', desc: '综合各维度分析，生成操作建议' },
]

async function run() {
  loading.value = true
  result.value = null
  stepIndex.value = 0

  const timer = setInterval(() => {
    if (stepIndex.value < steps.length) stepIndex.value++
    else clearInterval(timer)
  }, 1800)

  try {
    const res = await agentCollaborate(props.stockCode)
    result.value = res.data || res
  } catch (e) {
    console.error('AI分析失败', e)
    ElMessage.error('AI分析失败：' + (e.message || '网络错误'))
    result.value = null
  } finally {
    clearInterval(timer)
    stepIndex.value = steps.length
    loading.value = false
  }
}

function renderMarkdown(text) {
  if (!text) return ''
  return marked(text, { breaks: true, gfm: true })
}
</script>

<style scoped>
.agent-header { display: flex; justify-content: space-between; align-items: center; }
.agent-placeholder { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 32px 0; color: #c0c4cc; font-size: 14px; }
.collaborating { padding: 8px 0; }
.agent-steps { max-width: 400px; margin: 0 auto; }
.analysis-card { border-radius: 8px; padding: 16px; background: #f7f8fa; border: 1px solid #e4e7ed; }
.analysis-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.analysis-duration { margin-left: auto; font-size: 12px; color: #909399; }
.analysis-content { font-size: 14px; line-height: 1.8; color: #303133; white-space: pre-wrap; }
.analysis-content :deep(h1) { font-size: 18px; margin: 16px 0 8px; }
.analysis-content :deep(h2) { font-size: 16px; margin: 14px 0 8px; }
.analysis-content :deep(h3) { font-size: 14px; margin: 12px 0 6px; }
.analysis-content :deep(strong) { font-weight: 600; color: #409eff; }
.analysis-content :deep(p) { margin: 8px 0; }
</style>
