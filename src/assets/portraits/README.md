# 零与先知：主线立绘与头像

本组为用户明确授权“缺少角色图片时自行生成并用PS处理”后，为游戏对白和菜单制作的图像资产，不替换已批准的3D人物模型。

依据：`outputs/零-用户设计-独立建模图/正图.png`及`outputs/先知-用户设计-独立建模图/正图.png`。生成时锁定银短发/青眼/机械前臂/白短外套与黑长发/红眼/白长外套/机械光环；没有引用其他游戏的角色图或商用立绘。

生成：本会话内置imagegen，2026-11-30；原始结果`exec-3b053682-02f1-42f1-819e-f79098a0b584.png`。副本保存于`design/art/dialogue-portraits-atlas-original.png`。图像确有RGBA透明通道，黑色显示并非需要抠除的实体背景，未二次误抠发丝和光环。

Photoshop处理：新开atlas，分别裁切角色和面部范围，保留透明边缘，导出本目录4张PNG。母稿`design/art/dialogue-portraits-master.psd`包含ZERO/ORACLE独立人物层和隐藏原atlas底图，共3层；未烘焙游戏文字。没有改动用户其他Photoshop文档。

| 文件 | 尺寸 | 用途 |
|---|---|---|
| zero-dialogue.png | 690×976 | 零的菜单/对白立绘 |
| oracle-dialogue.png | 800×1008 | 先知的菜单/对白立绘 |
| zero-avatar.png | 490×470 | 零的对白头像 |
| oracle-avatar.png | 450×480 | 先知的对白头像 |

已验证文件存在、PNG尺寸与透明通道；原始参考/生成图/PSD均保留追溯。最终页面显示需与对应浏览器验收记录一起评估，不把单独导出图片当作游戏接入完成。
