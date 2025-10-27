# 飞书仪表盘桑基图插件（前端示例）

> 适合新手：无需数据库和 Node.js，先用静态页面开发与预览，后续再接入飞书仪表盘。

## 开发思路

- 目标是在飞书多维表格的仪表盘中，添加一个第三方插件（入口 URL 指向本页面），显示桑基图。
- 桑基图使用 ECharts 实现，插件通过 `postMessage` 从飞书仪表盘父窗口接收数据。
- 数据格式约定为记录数组，包含 `source`、`target`、`value` 字段。

## 本地预览

1. 在本目录下有 `index.html`、`styles.css`、`main.js`。
2. 启动任意静态服务器（例如 Python）：
   ```bash
   python -m http.server 5500
   ```
3. 浏览器打开 `http://localhost:5500/` 看到桑基图示例。

> 若没有 Python，也可以安装 Node 后使用：
> ```bash
> npx serve -p 5500
> ```

## 与飞书仪表盘对接（简版步骤）

1. 具备企业管理员或开发者权限，进入飞书开发者后台。
2. 创建“仪表盘插件”，填写基本信息，并将插件入口 URL 指向你部署的页面（例如 `https://your-domain/sankey/index.html`）。
3. 在仪表盘中添加该插件组件后，插件会以 iframe 的方式被嵌入，并由父窗口向插件页面发送数据。
4. 插件页面通过 `window.addEventListener('message', ...)` 接收数据，转换为桑基图结构并渲染。默认示例数据也可用于本地调试。

### 期望的数据消息格式（与父窗口约定）

- 方式 A：直接发送节点与链接
  ```js
  parent.postMessage({
    type: 'dashboard-data',
    payload: {
      nodes: [{ name: '来源A' }, { name: '去向X' }],
      links: [{ source: '来源A', target: '去向X', value: 5 }]
    }
  }, '*');
  ```
- 方式 B：发送记录数组，插件自行转换
  ```js
  parent.postMessage({
    type: 'dashboard-data',
    payload: {
      records: [
        { source: '来源A', target: '去向X', value: 5 },
        { source: '来源A', target: '去向Y', value: 3 },
      ],
      fieldMap: { source: 'source', target: 'target', value: 'value' }
    }
  }, '*');
  ```

## 注意事项

- 第三方仪表盘插件一般通过 iFrame 承载，移动端和分享页的可见性受 SDK 限制（以官方说明为准）。
- 部署需使用 HTTPS 站点，确保仪表盘能正常加载插件入口。
- 字段名和数据类型务必与约定一致，数值字段可通过多维表格的计算列或预处理确保为数字。

## 下一步（进阶）

- 根据飞书官方“仪表盘插件开发指南”完善数据读取、字段映射配置、交互配置等。
- 增加颜色、节点排序、级联布局等自定义项。
- 如需后端：再引入 Node.js 或其他后端以处理数据聚合或鉴权。