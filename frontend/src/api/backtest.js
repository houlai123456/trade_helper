import request from './request'

/**
 * 执行回测
 * @param {Object} params - 回测参数
 * @param {Array<string>} params.stockCodes - 股票代码列表
 * @param {string} params.startDate - 开始日期 (YYYY-MM-DD)
 * @param {string} params.endDate - 结束日期 (YYYY-MM-DD)
 * @param {number} params.initialCapital - 初始资金
 * @param {number} params.holdingDays - 持仓天数
 * @param {number} params.takeProfitThreshold - 止盈阈值(%)
 * @param {number} params.stopLossThreshold - 止损阈值(%)
 * @param {number} params.commissionRate - 手续费率(%)
 */
export function runBacktest(params) {
  return request.post('/backtest/run', params, { timeout: 120000 })
}

/**
 * 快速回测（使用默认参数）
 * @param {string} stockCode - 股票代码
 * @param {number} days - 回测天数，默认90天
 */
export function quickBacktest(stockCode, days = 90) {
  return request.get('/backtest/quick', {
    params: { stockCode, days },
    timeout: 60000
  })
}

/**
 * 参数扫描（寻找最优参数组合）
 * @param {Object} params - 扫描参数
 * @param {Array<string>} params.stockCodes - 股票代码列表
 * @param {string} params.startDate - 开始日期
 * @param {string} params.endDate - 结束日期
 * @param {Array<number>} params.holdingDaysList - 持仓天数列表
 * @param {Array<number>} params.takeProfitList - 止盈阈值列表
 * @param {Array<number>} params.stopLossList - 止损阈值列表
 */
export function parameterScan(params) {
  return request.post('/backtest/param-scan', params, { timeout: 300000 })
}

/**
 * 批量回测（多个股票）
 * @param {Object} params - 回测参数
 * @param {Array<string>} params.stockCodes - 股票代码列表
 * @param {string} params.startDate - 开始日期
 * @param {string} params.endDate - 结束日期
 */
export function batchBacktest(params) {
  return request.post('/backtest/batch', params, { timeout: 180000 })
}

/**
 * 获取回测报告摘要
 * @param {string} stockCode - 股票代码
 * @param {number} days - 回测天数，默认90天
 */
export function getBacktestSummary(stockCode, days = 90) {
  return request.get('/backtest/summary', {
    params: { stockCode, days },
    timeout: 60000
  })
}
