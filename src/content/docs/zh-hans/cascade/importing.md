---
title: "导入工作流，看清哪些需要您处理"
description: "把现有工作流导入 Cascade，并在报告中查看哪些内容已映射过来，哪些是以关闭状态到达的。"
---

把您已经搭好的工作流带进 Cascade，并附一份报告，说明哪些已经过来、哪些需要您处理。

运行下面的命令，转换从其他工具导出为 JSON 的工作流：

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

它只带过来有把握的内容：它认识的步骤，以及这些步骤设置里的字段读取。其余一切都以关闭状态到达，原始设置保存在它的备注里。报告逐项列出原因。它从不把 JavaScript 表达式变成对其含义的猜测。它也从不带入凭据，因为导出文件里没有凭据，所以报告会说明哪个位置需要哪个凭据。随后 `workflows import workflow.yaml` 就会把它导入。
