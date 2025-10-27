// 简易日志输出
const logEl = document.getElementById('log');
function log(msg) {
  const p = document.createElement('div');
  p.textContent = `[log] ${msg}`;
  logEl.appendChild(p);
}

// 初始化图表
const chartEl = document.getElementById('chart');
// 延迟初始化，等待 ECharts 就绪
let chart = null;
function initChart() {
  if (!window.echarts) {
    log('ECharts 未加载，等待或检查网络/CDN');
    return;
  }
  if (chart) return;
  chart = echarts.init(chartEl);
  window.addEventListener('resize', () => chart && chart.resize());
}
if (window.echarts) initChart();
// 动态脚本加载完成时触发的事件（由 index.html 派发）
document.addEventListener('echarts-ready', initChart);

// 示例数据（若未接收到飞书仪表盘的数据则使用它）
const sampleData = {
  nodes: [
    { name: '来源A' },
    { name: '来源B' },
    { name: '去向X' },
    { name: '去向Y' },
    { name: '去向Z' },
  ],
  links: [
    { source: '来源A', target: '去向X', value: 5 },
    { source: '来源A', target: '去向Y', value: 3 },
    { source: '来源B', target: '去向Y', value: 4 },
    { source: '来源B', target: '去向Z', value: 2 },
  ],
};

function renderSankey(nodes, links) {
  initChart();
  if (!chart) {
    log('图表尚未初始化，暂不渲染');
    return;
  }
  const option = {
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'sankey',
        data: nodes,
        links,
        emphasis: { focus: 'adjacency' },
        lineStyle: { color: 'gradient', curveness: 0.5 },
        label: { color: '#333' },
        nodeGap: 12,
        nodeWidth: 20,
        draggable: true,
      },
    ],
  };
  chart.setOption(option);
}

// 将多维表格或仪表盘记录转换为桑基图结构
// 期望每条记录包含：source(来源)，target(去向)，value(数值)
function recordsToSankey(records, fieldMap) {
  const sourceKey = fieldMap?.source || 'source';
  const targetKey = fieldMap?.target || 'target';
  const valueKey = fieldMap?.value || 'value';

  const links = [];
  const nodeSet = new Set();
  for (const r of records) {
    const s = r[sourceKey];
    const t = r[targetKey];
    const vRaw = r[valueKey];
    if (s == null || t == null) continue;
    const v = Number(vRaw) || 0;
    links.push({ source: String(s), target: String(t), value: v });
    nodeSet.add(String(s));
    nodeSet.add(String(t));
  }
  const nodes = Array.from(nodeSet).map((name) => ({ name }));
  return { nodes, links };
}

// 渲染默认示例（如果 1 秒内没有数据输入）
let dataLoaded = false;
setTimeout(() => {
  if (!dataLoaded) {
    log('未接收到飞书数据，使用内置示例数据');
    renderSankey(sampleData.nodes, sampleData.links);
  }
}, 1000);

// 接收来自飞书仪表盘父窗口的数据
// 由于不同插件的对接方式可能略有差异，这里采取通用的 postMessage 方案：
// - 期望父窗口发送的消息格式：{ type: 'dashboard-data', payload: { records: Array, fieldMap?: { source, target, value } } }
// - 也支持直接发送：{ type: 'dashboard-data', payload: { nodes, links } }
window.addEventListener('message', (evt) => {
  try {
    const msg = evt.data || {};
    if (msg.type === 'dashboard-data') {
      dataLoaded = true;
      const payload = msg.payload || {};
      let nodes = payload.nodes;
      let links = payload.links;
      if (!nodes || !links) {
        const records = payload.records || [];
        const fieldMap = payload.fieldMap || {};
        const sk = recordsToSankey(records, fieldMap);
        nodes = sk.nodes;
        links = sk.links;
      }
      log(`接收到 ${links.length} 条链接，${nodes.length} 个节点`);
      renderSankey(nodes, links);
    }
  } catch (e) {
    log(`处理消息失败: ${e?.message || e}`);
  }
});

// 告知父窗口已就绪（可选）
try {
  window.parent?.postMessage({ type: 'plugin-ready' }, '*');
} catch (_) {}