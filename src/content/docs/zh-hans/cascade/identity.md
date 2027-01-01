---
title: "身份与访问"
description: "自定义角色，LDAP、Active Directory 和 SAML 登录，以及 SCIM 账号同步，每个 Cascade 都内置，没有任何付费层级。"
---

谁能进来，进来之后能做什么。Cascade 把这一切提供给所有人。这里没有任何付费层级，背后也没有许可证检查。

下面的每个端点都在 `/api/v1/openapi.json` 的 OpenAPI 文档里，每个端点都有一个调用它的测试。

## 自定义角色

在编辑器里：设置，角色。所有人都能查看角色。所有者或管理员创建、修改和删除自定义角色，并在同一个界面里把角色分配给项目中的人员。

每个项目有四个内置角色：admin、editor、operator 和 viewer。它们写在代码里，永远不会变。当没有一个合适时，就创建自定义角色：一个名称和一份项目权限列表。

常见原因是产线负责人：能启动本产线的工作流并查看运行记录，但不修改任何内容：

```sh
curl -X POST $CASCADE/api/v1/roles -H "Authorization: Bearer $KEY" \
  -d '{"name":"line-lead","description":"runs the line","permissions":["project.read","workflow.read","workflow.execute","execution.read"]}'
```

然后用与内置角色相同的调用，把某人以该角色加入项目：

```sh
curl -X PUT $CASCADE/api/v1/projects/$PROJECT/members/$USER -d '{"role":"line-lead"}'
```

需要了解：

- `GET /api/v1/permissions` 列出角色可以带有的所有权限。`GET /api/v1/roles` 列出四个内置角色和各个自定义角色，以及每个角色能做什么。任何已登录的人都能读取这两个接口，因为项目管理员选择角色时需要它们。
- 创建、修改和删除自定义角色由实例所有者或管理员负责，需要 `role.manage` 权限。项目管理员可以把角色分配给自己项目里的人，但不能新建角色，所以没有人能给自己授予超出所得的权限。
- 角色只携带项目权限。它不能携带 `user.manage`、`audit.read` 或任何其他实例权限，请求这类权限会返回 400。
- 名称由 2 到 40 个小写字母、数字和连字符组成，以字母开头。之后不能更改，因为成员和服务账号是按名称持有角色的。四个内置名称已被占用。
- 更改角色的权限，会在所有持有该角色的人下一次请求时生效。没有任何缓存，所以不存在被移除的权限仍然可用的时间窗口。
- 服务账户密钥可以把自定义角色作为其项目角色。API 密钥的作用域仍会对它加以限制。
- 删除仍有人持有的角色会被拒绝并返回 409，并说明有多少成员和服务账号密钥持有它。请先把他们转走。
- 角色的变更会以 `role.created`、`role.updated`（含变更前后的权限）和 `role.deleted` 记入审计日志。

## LDAP 和 Active Directory

人们用自己在工厂里已有的用户名和密码登录，账户来自 OpenLDAP、389 Directory Server、FreeIPA 或 Active Directory。它与本地账户和 OIDC 并存，在您设置 `HOTLOOP_CASCADE_LDAP_URL` 之前保持关闭。

一次登录的过程如下：

1. 一个服务账号（如果目录允许，也可以是匿名搜索）用用户过滤器找到这个人。
2. 它查出此人所属的组。
3. 由目录本身校验密码，方式是以该用户身份绑定。Cascade 从不保存这个密码，也从不接触它的哈希。这里创建的账户没有自己的密码，所以 `/login` 绝不会把目录密码当作本地密码接受。
4. 除非您关闭，账户会在首次登录时创建。此后每次登录，他们的角色都跟随所在的组。

开启后，登录页会多出第二个表单。同样的事用一次调用即可完成：`POST /auth/ldap/login`，请求体为 `{"username": "...", "password": "..."}`。用户名错误和密码错误得到相同的回应。空密码永远到不了目录，因为大多数目录会把空密码的绑定当作成功。

### 设置

它们都是环境变量。使用 Helm Chart 时，把它们放在 `env` 里，绑定密码则从 Secret 放进 `extraEnv`。

| 变量 | 作用 |
|---|---|
| `HOTLOOP_CASCADE_LDAP_URL` | `ldap://host:389` 或 `ldaps://host:636`。用它来启用。 |
| `HOTLOOP_CASCADE_LDAP_FLAVOR` | `ldap`（默认）或 `ad`。它只用来选择下面的默认值。 |
| `HOTLOOP_CASCADE_LDAP_START_TLS` | `true` 会在发送任何内容之前，把 `ldap://` 连接升级为加密连接。 |
| `HOTLOOP_CASCADE_LDAP_CA_FILE` | 用于信任目录证书的认证机构 PEM 文件。留空表示使用系统的。 |
| `HOTLOOP_CASCADE_LDAP_TLS_SERVER_NAME` | 当证书的主机名不是 URL 中的主机时，证书必须对应的名称。 |
| `HOTLOOP_CASCADE_LDAP_BIND_DN` | 用来查找人员的服务账号。留空表示匿名搜索。 |
| `HOTLOOP_CASCADE_LDAP_BIND_PASSWORD` 或 `_FILE` | 它的密码，或存放密码的文件。不能两者同时使用。没有密码的 DN 会被拒绝，因为那会变成匿名绑定。 |
| `HOTLOOP_CASCADE_LDAP_USER_BASE` | 必填。搜索人员所在的 DN。 |
| `HOTLOOP_CASCADE_LDAP_USER_FILTER` | 查找一个人。`{username}` 是他们输入的内容，已做转义。 |
| `HOTLOOP_CASCADE_LDAP_GROUP_BASE` | 搜索组所在的 DN。留空表示不查找组。 |
| `HOTLOOP_CASCADE_LDAP_GROUP_FILTER` | 查找一个人所属的组。`{dn}` 是此人的 DN，`{username}` 是他们输入的内容。 |
| `HOTLOOP_CASCADE_LDAP_ID_ATTR`、`_EMAIL_ATTR`、`_NAME_ATTR` | 稳定 ID、电子邮件和显示名称所用的属性。 |
| `HOTLOOP_CASCADE_LDAP_ROLES` | 以逗号分隔的 `group=role` 对：`supervisors=admin, operators=member`。组用其 `cn` 或完整 DN 命名。一个人所在各组中最强的角色生效。 |
| `HOTLOOP_CASCADE_LDAP_DEFAULT_ROLE` | `member`、`admin` 或 `none`。有角色映射时默认是 `none`，因此不在任何已映射组中的人会被拒绝。 |
| `HOTLOOP_CASCADE_LDAP_JIT` | `false` 表示只手动创建账号。默认 `true`。 |
| `HOTLOOP_CASCADE_LDAP_NAME` | 登录按钮对它的称呼。 |

`ldap` 的默认值是：用户过滤器 `(&(objectClass=inetOrgPerson)(uid={username}))`，组过滤器 `(&(|(objectClass=groupOfNames)(objectClass=groupOfUniqueNames)(objectClass=group))(member={dn}))`，id 为 `entryUUID`，邮箱为 `mail`，姓名为 `cn`。

`ad` 的默认值按 `sAMAccountName` 或用户主体名称查找用户，所以 `helpdesk` 和 `helpdesk@plant.example` 都能用。已禁用的账户不参与搜索。组使用嵌套成员规则（`member:1.2.840.113556.1.4.1941:={dn}`）。属于某个组、而该组又在已映射组之内的人，同样会获得对应角色。id 为 `objectGUID`，以 GUID 形式书写，邮箱为 `mail`，姓名为 `displayName`。

### 需要了解

- **Active Directory 要求加密。** 它会拒绝明文连接上的简单绑定，所以请使用 `ldaps://`，或者 `ldap://` 加 `START_TLS=true`。Cascade 会对照 CA 文件（或系统根证书）和服务器名称校验证书，没有任何设置可以跳过这项检查。自行签发证书的目录，需要把它的 CA 放进 `CA_FILE`。
- **账户绑定的是目录的 id，而不是名字。** 在目录里给某人改名，或把他们移到另一个 OU，在这里他们仍是同一个账户。没有 `mail` 的人无法创建账户（登录时会提示）。
- **地址以目录为准。** 这里已有的、邮箱相同的账户，会在该人第一次登录时与目录条目关联。不需要额外验证，与已验证的 OIDC 地址相同。请勿把它指向您自己不运营的目录。
- **实例的第一个账号就是它的所有者**，无论是怎样创建的。请先通过初始设置创建所有者。
- **在这里设置的第二重验证依然有效。** 目录密码只算一重验证。账户上有验证器应用或通行密钥的人，登录后会被要求使用。实例范围的 MFA 强制要求对所有人一视同仁。
- **密码错误同样会在这里锁定账户。** 与目录关联的账户连续错五次会锁定一分钟，并逐次翻倍，与本地账户相同。这发生在目录自身的锁定需要出手之前。目录不认识的人、密码错误和账户被锁，都会在审计日志中记为 `auth.login_failed` 或 `auth.login_refused`。目录放行但被 Cascade 拒绝的人（没有组、没有邮箱、JIT 关闭）记为 `auth.sso_refused`。
- **目录宕机是服务器错误，不是密码错误。** 登录页会说明目录没有响应，详细信息在日志里。
- 对目录的每次调用限时十五秒。用户过滤器只能匹配到一个人，匹配到两个会被拒绝并指明问题，而不是挑第一个。

## SAML

通过任意 SAML 2.0 身份提供方实现单点登录。Cascade 是服务提供方。它与本地账号、OIDC 和 LDAP 并存，在你指明提供方的元数据之前保持关闭。

步骤：

1. Cascade 在 `/auth/saml/metadata` 发布自己的元数据。把它交给提供方，或填入其中的两个值：实体 ID 和 assertion consumer service，即 `<public url>/auth/saml/acs`，HTTP-POST 绑定。
2. 把 `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` 设为提供方的元数据地址（类似 `https://sso.plant.example/saml/metadata`），或把 `HOTLOOP_CASCADE_SAML_IDP_METADATA_FILE` 设为保存在磁盘上的同一份文档。
3. 登录页会显示“使用以下方式登录”按钮。它指向 `/auth/saml/start`。

回程时它会检查五件事：响应的签名是否与提供方元数据中的证书相符、受众、时间窗口、是否在回应本浏览器发起的请求，以及登录是否在本浏览器中发起。无人请求的响应（在提供方那边发起的登录）会被拒绝。每次登录的状态只能用一次，所以截获的响应无法重放。

| 变量 | 作用 |
|---|---|
| `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` 或 `_FILE` | 提供方的元数据。二者之一即可启用 SAML；不能同时使用。 |
| `HOTLOOP_CASCADE_SAML_ENTITY_ID` | 此实例向提供方如何称呼自己。默认：它的元数据 URL。 |
| `HOTLOOP_CASCADE_SAML_KEY_FILE` 和 `_CERT_FILE` | 此实例的密钥对，PEM、RSA 或 EC。要么都设，要么都不设。默认：首次启动时在数据目录中生成并保留的 `saml-sp.key` 和 `saml-sp.crt`。 |
| `HOTLOOP_CASCADE_SAML_SIGN_REQUESTS` | `true` 会对 Cascade 发送的每个请求签名。必须把证书告知提供方。默认 `false`。 |
| `HOTLOOP_CASCADE_SAML_NAMEID_FORMAT` | Cascade 请求提供方用什么标识人员：`persistent`（默认）、`email` 或 `unspecified`。 |
| `HOTLOOP_CASCADE_SAML_SUBJECT_ATTR` | 用来代替 NameID 标识此人的属性。 |
| `HOTLOOP_CASCADE_SAML_EMAIL_ATTR`、`_NAME_ATTR`、`_GROUPS_ATTR` | 哪些属性存放电子邮件、显示名称和组。 |
| `HOTLOOP_CASCADE_SAML_ROLES`、`_DEFAULT_ROLE`、`_JIT`、`_NAME` | 与 LDAP 相同：组到角色的映射对、不在任何组中的人的角色、是否在首次登录时创建账号，以及按钮的名称。 |

没有属性设置时，Cascade 会查找常见的名称。邮箱是 `email`、`mail`、`emailAddress`、LDAP 对象 id `urn:oid:0.9.2342.19200300.100.1.3`，或声明 URI `.../claims/emailaddress`。NameID 是地址时，它会回退到 NameID。姓名是 `displayName`、`name`，或名加姓。组是 `groups`、`group`、`memberOf`、URI `.../claims/Group` 以及 Microsoft 的组声明。

需要了解：

- **请求持久 id。** 账户绑定的是 NameID，而临时 id 每次登录都会变。Cascade 请求的是持久 id。遇到临时 id，它会拒绝并给出说明，所以不会每次登录都创建新账户。如果您的提供方只能发送临时 id，请在 `SUBJECT_ATTR` 中指定一个稳定的属性。
- **地址以提供方为准。** 与 LDAP 一样，首次 SAML 登录会关联邮箱相同的现有账户。
- **在代理之后，请把 `HOTLOOP_CASCADE_PUBLIC_URL` 设为人们实际使用的地址。** 提供方会向根据该地址生成的断言消费者 URL 发送 POST。
- **请使用 HTTPS。** 提供方从另一个站点用 POST 回应，所以把登录绑定到其浏览器的 cookie 会跨站传递。浏览器只在安全连接上允许这样做。
- **有多个 pod 时**，所有 pod 需要同一对密钥。把它放进 secret，并用 `KEY_FILE` 和 `CERT_FILE` 指定，否则每个 pod 会各自生成一对。
- 在这里设置的第二重验证，在 SAML 登录后依然有效。提供方自己的多重验证永远不会取代它。
- 不支持单点登出。登出只会结束这里的会话。

## EmberNET 仪表板

从 EmberNET 仪表板打开 Cascade，您就已经登录了。仪表板在每次请求时为您担保，Cascade 检验这份凭证。它与本地账户、OIDC、LDAP 和 SAML 并存，在您把仪表板的公钥交给 Cascade 之前保持关闭。

仪表板用只有它自己持有的密钥签发一个短期令牌，通过 `X-Embernet-Assertion` 头发送。Cascade 用公钥那一半校验签名，所以集群里的其他 pod 都无法伪造。令牌写明您是谁、您的租户、它所针对的唯一应用，以及您的仪表板角色。Cascade 会拒绝用于其他应用或租户的令牌、已过期的令牌，以及由任何其他密钥签发的令牌。HotLoop Gateway 和 Flow 用同一份代码执行同样的检查。

| 变量 | 作用 |
|---|---|
| `HOTLOOP_CASCADE_DASHBOARD_PUBLIC_KEY_FILE` | 仪表板的公钥，PEM 格式，ECDSA P-256。设置后即开启仪表板登录。 |
| `HOTLOOP_CASCADE_DASHBOARD_AUDIENCE` | `<tenant>/<release>`，仪表板为其签发令牌的应用。必填。 |
| `HOTLOOP_CASCADE_DASHBOARD_ISSUER`, `_HEADER` | 仪表板使用的签发者和请求头。默认值是 `embernet-dashboard` 和 `X-Embernet-Assertion`。 |
| `HOTLOOP_CASCADE_DASHBOARD_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | 与 LDAP 相同：仪表板角色到 Cascade 角色的对应、不属于任何一组的人所用的角色、是否在首次登录时创建账户，以及名称。 |
| `HOTLOOP_CASCADE_DASHBOARD_TRUST_MFA` | `true` 把仪表板自己的登录算作第二重验证，因为仪表板已经要求过一次。默认为 `true`。 |

需要了解：

- **您的仪表板角色会跟着您。** 在仪表板里更改角色，您的 Cascade 角色在下一次请求时随之改变。账户在您第一次打开 Cascade 时创建。空实例上的第一个账户是所有者。
- **页面在仪表板的框架里打开。** 开启仪表板登录后，Cascade 的页面允许被嵌入框架，内容策略的其余部分保持不变。
- **其余一切留在这里。** SAML、LDAP、SCIM 和审计日志的工作方式不变。每次仪表板登录在审计日志中记为 `auth.login`，方式为 `sso`。

## SCIM

在编辑器里，设置，登录与 SCIM 会显示 SCIM 是否开启、要交给提供方的基础 URL，以及令牌。一个按钮创建令牌（只显示一次），另一个按钮撤销令牌。LDAP、SAML 和 OpenID Connect 在实例启动时通过环境变量设置。同一个界面显示哪些已开启，以及提供方指向哪里（SAML 元数据和 ACS URL），而修改则交给环境变量。

SCIM 是身份提供方让账户与其目录保持同步的方式。人员入职时创建、调动时更改、离职时停用，并维护组。Cascade 是 SCIM 服务器（RFC 7643 和 7644，2.0 版），提供方是客户端。它按 RFC 的规定以及常见身份提供方发送的内容构建。每个版本都用 scim2-tester 测试，这是另一个团队开发的 SCIM 客户端，会运行它拥有的所有检查。在您设置 `HOTLOOP_CASCADE_SCIM=true` 之前保持关闭。

设置步骤：

1. 用 `HOTLOOP_CASCADE_SCIM=true` 启用它并重启。
2. 以实例所有者或管理员身份为提供方创建令牌：`POST /api/v1/scim-tokens`，请求体为 `{"name": "plant directory"}`。响应里的 `secret`（以 `hlcs_` 开头）只显示一次，请立刻填入提供方。`GET /api/v1/scim-tokens` 列出令牌及每个令牌最近一次使用的时间，`DELETE /api/v1/scim-tokens/{token}` 撤销一个。创建令牌必须由已登录的人操作。API 密钥无法创建，所以泄露的密钥不能再生成更多令牌。
3. 把基础 URL `<public url>/scim/v2` 和作为 bearer 令牌的令牌交给提供方。

每次调用都需要令牌，每个响应都是 `application/scim+json`。调用记录在审计日志中，以令牌名称作为操作者，所以 `user.created`、`user.disabled` 等事件会说明是哪个提供方做的。SCIM 事件有 `scim.user_deleted`、`scim.group_created`、`scim.group_updated` 和 `scim.group_deleted`。

### 它提供什么

`/ServiceProviderConfig`、`/ResourceTypes` 和 `/Schemas` 如实说明支持什么，只说真实的部分。也就是过滤和 PATCH，不含批量、排序、ETag 和改密。

| 资源 | 调用 |
|---|---|
| `/Users` | `GET`（列表，支持 `filter`、`startIndex`、`count`、`attributes`、`excludedAttributes`）、`POST`、`GET /{id}`、`PUT /{id}`、`PATCH /{id}`、`DELETE /{id}` |
| `/Groups` | 相同 |
| `/.search`、`/Users/.search`、`/Groups/.search` | 查询放在请求体中的 `POST` |

- **用户** 包含 `userName`、`externalId`、`name`（`formatted`、`givenName`、`familyName`）、`displayName`、`emails` 和 `active`。账户的邮箱取主邮箱，没有则取工作邮箱，再没有则取第一个，都没有时，若是地址则取 `userName`。没有地址的一律返回 400。提供方发送什么就原样返回什么：它没发的名称不会凭空编造。`groups` 以只读形式返回。
- **组**由 `displayName`、`externalId` 和 `members` 组成，每个成员是一个用户的 ID。不是用户的成员返回 400。
- **过滤器** 支持完整语法，即 `eq ne co sw ew gt ge lt le pr`、`and`、`or`、`not`、括号和 `attr[filter]`。匹配忽略大小写，`id` 和 `externalId` 除外。错误的过滤器返回 400，并带有 `scimType: invalidFilter`。
- **PATCH** 接受带或不带路径的 `add`、`replace` 和 `remove`，大小写不限。它能读取 `emails[type eq "work"].value` 和 `members[value eq "id"]` 这样的值路径，也能读取 `true` 或部分提供方发送的字符串 `"False"` 形式的布尔值。它所改动的内容与 PUT 完全相同。
- **列表**按账号创建的顺序排列，除非 `count` 另有指定，每页 100 条，最多 200 条。

### 它不会做什么

- **它不会动所有者。** 实例所有者不在列表中，无法被获取、PATCH、删除，也无法加入组。属于所有者的邮箱会产生冲突。
- **它保留每个账户。** `DELETE` 会停用该用户，结束其会话、把他们移出所在的组，并对 SCIM 隐藏。他们创建的一切以及每条审计记录都保留。如果提供方用同一个地址再次创建，就会回到同一个账户，并且处于启用状态。`active: false` 只停用，不隐藏。
- **SCIM 账户没有密码。** 它通过 OIDC、SAML 或 LDAP 登录，这些方式靠地址与它关联。
- **它不碰项目。** SCIM 处理账号和实例角色。谁在哪个项目里，仍由这里决定。

### 由组决定角色

默认情况下，新账号是成员，SCIM 从不更改任何人的角色。要让组来决定，请把组名映射到角色：

```
HOTLOOP_CASCADE_SCIM_ROLES="Plant Admins=admin, Plant Members=member"
HOTLOOP_CASCADE_SCIM_DEFAULT_ROLE=member
```

此后，每当成员关系变化，一个人的角色就随其所在的组而变。映射到的最高权限角色胜出，不在任何组里的人获得默认角色。只能映射 `admin` 和 `member`，因为提供方永远不会创建所有者。请只使用一个角色来源。如果 OIDC 或 SAML 也把组映射到角色，谁最后更改了某人的角色谁就生效，所以两者会互相争夺。

提供方需要相同的组名，并且要连同成员一起推送组，所有支持 SCIM 组的提供方都是这样做的。
