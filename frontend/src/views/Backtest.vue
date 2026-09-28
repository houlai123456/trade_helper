<template>
  <div class="backtest-page">
    <el-card class="header-card">
      <h2>策略回测</h2>
      <p class="description">基于历史数据验证Agent投资策略的有效性，支持参数扫描和批量回测</p>
    </el-card>

    <div class="content-layout">
      <!-- 左侧配置面板 -->
      <el-card class="config-card">
        <template #header>
          <span>回测配置</span>
        </template>

        <el-form :model="config" label-width="120px" label-position="left">
          <el-form-item label="回测模式">
            <el-radio-group v-model="backtestMode">
              <el-radio-button label="quick">快速回测</el-radio-button>
              <el-radio-button label="custom">自定义回测</el-radio-button>
              <el-radio-button label="param-scan">参数扫描</el-radio-button>
              <el-radio-button label="batch">批量回测</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <!-- 快速回测 -->
          <template v-if="backtestMode === 'quick'">
            <el-form-item label="股票代码">
              <el-input v-model="quickConfig.stockCode" placeholder="例如: sh600519" />
            </el-form-item>
            <el-form-item label="回测天数">
              <el-input-number v-model="quickConfig.days" :min="30" :max="365" />
            </el-form-item>
          </template>

          <!-- 自定义/批量回测 -->
          <template v-if="backtestMode === 'custom' || backtestMode === 'batch'">
            <el-form-item label="股票代码">
              <el-select
                v-model="config.stockCodes"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="输入或选择股票代码"
                style="width: 100%"
              >
                <el-option
                  v-for="code in popularStocks"
                  :key="code.value"
                  :label="code.label"
                  :value="code.value"
                />
              </el-select>
            </el-form-item>

            <el-form-item label="回测周期">
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="初始资金">
              <el-input-number v-model="config.initialCapital" :min="10000" :step="10000" />
            </el-form-item>

            <el-form-item label="持仓天数">
              <el-input-number v-model="config.holdingDays" :min="1" :max="60" />
            </el-form-item>

            <el-form-item label="止盈阈值(%)">
              <el-input-number v-model="config.takeProfitThreshold" :min="1" :max="100" :step="1" />
            </el-form-item>

            <el-form-item label="止损阈值(%)">
              <el-input-number v-model="config.stopLossThreshold" :min="-50" :max="-1" :step="1" />
            </el-form-item>

            <el-form-item label="手续费率(%)">
              <el-input-number v-model="config.commissionRate" :min="0" :max="1" :step="0.01" :precision="2" />
            </el-form-item>
          </template>

          <!-- 参数扫描 -->
          <template v-if="backtestMode === 'param-scan'">
            <el-form-item label="股票代码">
              <el-input v-model="scanConfig.stockCode" placeholder="例如: sh600519" />
            </el-form-item>

            <el-form-item label="回测周期">
              <el-date-picker
                v-model="scanDateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="持仓天数列表">
              <el-select v-model="scanConfig.holdingDaysList" multiple placeholder="选择要测试的持仓天数">
                <el-option :value="5" label="5天" />
                <el-option :value="7" label="7天" />
                <el-option :value="10" label="10天" />
                <el-option :value="15" label="15天" />
                <el-option :value="20" label="20天" />
              </el-select>
            </el-form-item>

            <el-form-item label="止盈阈值列表(%)">
              <el-select v-model="scanConfig.takeProfitList" multiple placeholder="选择要测试的止盈阈值">
                <el-option :value="5" label="5%" />
                <el-option :value="8" label="8%" />
                <el-option :value="10" label="10%" />
                <el-option :value="12" label="12%" />
                <el-option :value="15" label="15%" />
              </el-select>
            </el-form-item>

            <el-form-item label="止损阈值列表(%)">
              <el-select v-model="scanConfig.stopLossList" multiple placeholder="选择要测试的止损阈值">
                <el-option :value="-3" label="-3%" />
                <el-option :value="-5" label="-5%" />
                <el-option :value="-7" label="-7%" />
                <el-option :value="-10" label="-10%" />
              </el-select>
            </el-form-item>
          </template>

          <el-form-item>
            <el-button type="primary" :loading="loading" @click="handleRunBacktest" style="width: 100%">
              {{ loading ? '回测中...' : '开始回测' }}
            </el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <!-- 右侧结果展示 -->
      <el-card class="result-card">
        <template #header>
          <span>回测结果</span>
        </template>

        <div v-if="!result" class="empty-result">
          <el-empty description="配置参数后点击"开始回测"查看结果" />
        </div>

        <div v-else class="result-content">
          <!-- 基本指标 -->
          <div class="metrics-section">
            <h3>基本指标</h3>
            <el-row :gutter="16">
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">总收益率</div>
                  <div :class="['metric-value', result.basicMetrics.totalReturn >= 0 ? 'positive' : 'negative']">
                    {{ (result.basicMetrics.totalReturn || 0).toFixed(2) }}%
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">胜率</div>
                  <div class="metric-value">
                    {{ (result.basicMetrics.winRate || 0).toFixed(2) }}%
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">总交易次数</div>
                  <div class="metric-value">
                    {{ result.basicMetrics.totalTrades || 0 }}
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">盈亏比</div>
                  <div class="metric-value">
                    {{ (result.basicMetrics.profitFactor || 0).toFixed(2) }}
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>

          <!-- 风险指标 -->
          <div class="metrics-section">
            <h3>风险指标</h3>
            <el-row :gutter="16">
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">最大回撤</div>
                  <div class="metric-value negative">
                    {{ (result.riskMetrics.maxDrawdown || 0).toFixed(2) }}%
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">夏普比率</div>
                  <div class="metric-value">
                    {{ (result.riskMetrics.sharpeRatio || 0).toFixed(2) }}
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">波动率</div>
                  <div class="metric-value">
                    {{ (result.riskMetrics.volatility || 0).toFixed(2) }}%
                  </div>
                </div>
              </el-col>
              <el-col :span="6">
                <div class="metric-card">
                  <div class="metric-label">卡玛比率</div>
                  <div class="metric-value">
                    {{ (result.riskMetrics.calmarRatio || 0).toFixed(2) }}
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>

          <!-- 参数扫描结果 -->
          <div v-if="result.paramScanResults && result.paramScanResults.length > 0" class="metrics-section">
            <h3>参数扫描结果（前10组最优参数）</h3>
            <el-table :data="result.paramScanResults.slice(0, 10)" stripe style="width: 100%">
              <el-table-column prop="rank" label="排名" width="80" />
              <el-table-column prop="holdingDays" label="持仓天数" width="100" />
              <el-table-column prop="takeProfit" label="止盈(%)" width="100" />
              <el-table-column prop="stopLoss" label="止损(%)" width="100" />
              <el-table-column prop="totalReturn" label="收益率(%)" width="120">
                <template #default="{ row }">
                  <span :class="row.totalReturn >= 0 ? 'positive' : 'negative'">
                    {{ row.totalReturn.toFixed(2) }}%
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="sharpeRatio" label="夏普比率" width="120">
                <template #default="{ row }">
                  {{ row.sharpeRatio.toFixed(2) }}
                </template>
              </el-table-column>
              <el-table-column prop="maxDrawdown" label="最大回撤(%)" width="120">
                <template #default="{ row }">
                  <span class="negative">{{ row.maxDrawdown.toFixed(2) }}%</span>
                </template>
              </el-table-column>
              <el-table-column prop="winRate" label="胜率(%)" width="100">
                <template #default="{ row }">
                  {{ row.winRate.toFixed(2) }}%
                </template>
              </el-table-column>
            </el-table>
          </div>

          <!-- 交易记录 -->
          <div v-if="result.trades && result.trades.length > 0" class="metrics-section">
            <h3>交易记录（最近20笔）</h3>
            <el-table :data="result.trades.slice(0, 20)" stripe style="width: 100%" max-height="400">
              <el-table-column prop="stockCode" label="股票代码" width="120" />
              <el-table-column prop="action" label="操作" width="80">
                <template #default="{ row }">
                  <el-tag :type="row.action === 'BUY' ? 'danger' : 'success'" size="small">
                    {{ row.action === 'BUY' ? '买入' : '卖出' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="date" label="日期" width="120" />
              <el-table-column prop="price" label="价格" width="100">
                <template #default="{ row }">
                  ¥{{ row.price.toFixed(2) }}
                </template>
              </el-table-column>
              <el-table-column prop="quantity" label="数量" width="100" />
              <el-table-column prop="profit" label="收益" width="120">
                <template #default="{ row }">
                  <span v-if="row.profit" :class="row.profit >= 0 ? 'positive' : 'negative'">
                    {{ row.profit >= 0 ? '+' : '' }}{{ row.profit.toFixed(2) }}%
                  </span>
                  <span v-else>-</span>
                </template>
              </el-table-column>
              <el-table-column prop="reason" label="原因" min-width="150" />
            </el-table>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import {
  runBacktest,
  quickBacktest,
  parameterScan,
  batchBacktest
} from '@/api/backtest'

const backtestMode = ref('quick')
const loading = ref(false)
const result = ref(null)

// 快速回测配置
const quickConfig = reactive({
  stockCode: 'sh600519',
  days: 90
})

// 自定义回测配置
const config = reactive({
  stockCodes: ['sh600519'],
  initialCapital: 100000,
  holdingDays: 7,
  takeProfitThreshold: 10,
  stopLossThreshold: -5,
  commissionRate: 0.03
})

const dateRange = ref(['2024-01-01', '2024-12-31'])

// 参数扫描配置
const scanConfig = reactive({
  stockCode: 'sh600519',
  holdingDaysList: [5, 7, 10],
  takeProfitList: [8, 10, 12],
  stopLossList: [-3, -5, -7]
})

const scanDateRange = ref(['2024-01-01', '2024-12-31'])

// 常用股票
const popularStocks = [
  { value: 'sh600519', label: '贵州茅台 (sh600519)' },
  { value: 'sz000858', label: '五粮液 (sz000858)' },
  { value: 'sh600036', label: '招商银行 (sh600036)' },
  { value: 'sz000001', label: '平安银行 (sz000001)' },
  { value: 'sh601318', label: '中国平安 (sh601318)' },
  { value: 'sz300750', label: '宁德时代 (sz300750)' }
]

// 执行回测
const handleRunBacktest = async () => {
  loading.value = true
  result.value = null

  try {
    let res

    if (backtestMode.value === 'quick') {
      if (!quickConfig.stockCode) {
        ElMessage.warning('请输入股票代码')
        return
      }
      res = await quickBacktest(quickConfig.stockCode, quickConfig.days)
    } else if (backtestMode.value === 'param-scan') {
      if (!scanConfig.stockCode) {
        ElMessage.warning('请输入股票代码')
        return
      }
      if (!scanDateRange.value || scanDateRange.value.length !== 2) {
        ElMessage.warning('请选择回测周期')
        return
      }
      res = await parameterScan({
        stockCodes: [scanConfig.stockCode],
        startDate: scanDateRange.value[0],
        endDate: scanDateRange.value[1],
        holdingDaysList: scanConfig.holdingDaysList,
        takeProfitList: scanConfig.takeProfitList,
        stopLossList: scanConfig.stopLossList
      })
    } else if (backtestMode.value === 'batch') {
      if (!config.stockCodes || config.stockCodes.length === 0) {
        ElMessage.warning('请选择至少一个股票代码')
        return
      }
      if (!dateRange.value || dateRange.value.length !== 2) {
        ElMessage.warning('请选择回测周期')
        return
      }
      res = await batchBacktest({
        stockCodes: config.stockCodes,
        startDate: dateRange.value[0],
        endDate: dateRange.value[1],
        initialCapital: config.initialCapital,
        holdingDays: config.holdingDays,
        takeProfitThreshold: config.takeProfitThreshold,
        stopLossThreshold: config.stopLossThreshold,
        commissionRate: config.commissionRate
      })
    } else {
      // custom
      if (!config.stockCodes || config.stockCodes.length === 0) {
        ElMessage.warning('请选择至少一个股票代码')
        return
      }
      if (!dateRange.value || dateRange.value.length !== 2) {
        ElMessage.warning('请选择回测周期')
        return
      }
      res = await runBacktest({
        stockCodes: config.stockCodes,
        startDate: dateRange.value[0],
        endDate: dateRange.value[1],
        initialCapital: config.initialCapital,
        holdingDays: config.holdingDays,
        takeProfitThreshold: config.takeProfitThreshold,
        stopLossThreshold: config.stopLossThreshold,
        commissionRate: config.commissionRate
      })
    }

    result.value = res.data || res
    ElMessage.success('回测完成')
  } catch (error) {
    ElMessage.error('回测失败: ' + (error.message || '未知错误'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.backtest-page {
  padding: 20px;
  height: calc(100vh - 60px);
  overflow: auto;
}

.header-card {
  margin-bottom: 20px;
}

.header-card h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
}

.description {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.content-layout {
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 20px;
  height: calc(100% - 140px);
}

.config-card,
.result-card {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.config-card :deep(.el-card__body) {
  overflow-y: auto;
  flex: 1;
}

.result-card :deep(.el-card__body) {
  overflow-y: auto;
  flex: 1;
}

.empty-result {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.result-content {
  padding-bottom: 20px;
}

.metrics-section {
  margin-bottom: 30px;
}

.metrics-section h3 {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.metric-card {
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
  text-align: center;
}

.metric-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}

.metric-value.positive {
  color: #f56c6c;
}

.metric-value.negative {
  color: #67c23a;
}

.positive {
  color: #f56c6c;
}

.negative {
  color: #67c23a;
}
</style>
