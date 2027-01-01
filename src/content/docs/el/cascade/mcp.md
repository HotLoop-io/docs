---
title: "Ο διακομιστής MCP"
description: "Το Cascade έχει διακομιστή MCP που διαβάζει και γράφει: 106 εργαλεία, καθένα διαδρομή του API με δικό του χειριστή, δικαίωμα, αιτιολογία και γραμμή ελέγχου."
---

Το MCP λειτουργεί και προς τις δύο κατευθύνσεις στο Cascade, και αυτή η σελίδα έχει τα δύο μισά. Ο [διακομιστής](#ο-διακομιστής) είναι εκεί όπου ένας πράκτορας συνδέεται στο Cascade. Ο [πελάτης](#το-cascade-ως-πελάτης-mcp) είναι εκεί όπου ένα βήμα πράκτορα μέσα σε μια ροή εργασίας καλεί εργαλεία σε διακομιστές MCP που τρέχει κάποιος άλλος.

## Ο διακομιστής

Το Cascade έχει διακομιστή MCP, και διαβάζει και γράφει. Έρχεται ενεργοποιημένος, στο `/mcp` στην ίδια διεύθυνση με το API και τον επεξεργαστή. Ένας πράκτορας που συνδέεται σε αυτόν μπορεί να κάνει ό,τι μπορεί το πρόσωπο πίσω από το κλειδί του, και τίποτα παραπάνω. Δεν έχει λειτουργία μόνο ανάγνωσης για να την παρακάμψετε. Ένας διακομιστής που ένας πράκτορας μπορεί να κοιτάζει και να μην αγγίζει είναι μια σελίδα κατάστασης, και έχετε ήδη μία.

106 εργαλεία, και καθένα τους είναι διαδρομή του REST API. Μια κλήση περνά μέσα από τη διαδρομή και ποτέ δίπλα της. Ο δικός της χειριστής ελέγχει την άδεια, επικυρώνει το σώμα, κάνει την αλλαγή και γράφει τη γραμμή ελέγχου. Τίποτα δεν αντιγράφηκε στον διακομιστή MCP για να ξεφύγει, και τίποτα δεν έμεινε έξω ώστε να παρακαμφθεί.

Για εσάς αυτό σημαίνει ότι ένας πράκτορας που κρατά το κλειδί σας μπορεί να αλλάξει οτιδήποτε μπορείτε να αλλάξετε από τον επεξεργαστή, είτε είναι ροή εργασίας, διαπιστευτήριο, έργο ή άτομο. Δουλεύει μέσα στα όρια του ρόλου σας, και το αρχείο καταγραφής ελέγχου λέει ότι ήταν πράκτορας και ποιος.

### Σύνδεση

Φτιάξτε ένα κλειδί. Στον επεξεργαστή βρίσκεται στον λογαριασμό σας, ή με το API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Το διακριτικό επιστρέφει μία φορά και ξεκινά με `hlc_`. Ένα κλειδί κάνει ό,τι μπορεί ο κάτοχός του, περιορισμένο στα πεδία εφαρμογής του. Δώστε σε έναν πράκτορα `["workflow.read","execution.read"]` και μπορεί να κοιτάζει και να μην αγγίζει. Ένα κλειδί λογαριασμού υπηρεσίας λειτουργεί με τον ίδιο τρόπο, με ένα έργο, έναν ρόλο και έναν διαχειριστή έργου που το έφτιαξε. Είναι το σωστό κλειδί για μια μόνιμη ενσωμάτωση.

Έπειτα στρέψτε τον πελάτη στο `/mcp` και στείλτε το κλειδί ως bearer token. Η μεταφορά που μιλά είναι το streamable HTTP:

```json
{
  "mcpServers": {
    "cascade": {
      "type": "http",
      "url": "https://cascade.plant.example/mcp",
      "headers": { "Authorization": "Bearer hlc_..." }
    }
  }
}
```

Ένα αίτημα χωρίς κλειδί, με λάθος κλειδί, με ανακληθέν ή ληγμένο, ή με κλειδί του οποίου το άτομο έχει απενεργοποιηθεί, παίρνει 401 πριν φτάσει σε εργαλείο. Ένα κλειδί που ανακαλείται στη μέση μιας συνεδρίας σταματά να δουλεύει στην επόμενη κλήση του.

### Οι κανόνες

**Οι άδειες είναι της διαδρομής.** Το `whoami` λέει ποια έργα μπορεί να δει το κλειδί και τον ρόλο του σε καθένα. Ένα εργαλείο που το κλειδί δεν μπορεί να χρησιμοποιήσει απορρίπτεται με τον δικό της λόγο της διαδρομής. Αυτό είναι 403 για άδεια που λείπει και 404 για κάτι που δεν μπορεί να δει, οι ίδιες απαντήσεις που δίνει το REST API. Είναι απόφαση, όχι σφάλμα για να το παρακάμψετε.

**Μια εγγραφή θέλει αιτιολογία.** Κάθε εργαλείο που αλλάζει κάτι παίρνει ένα `reason` και αρνείται χωρίς αυτό. Γράφεται στο αρχείο ελέγχου με το κλειδί σας και το όνομα που έδωσε στον εαυτό του ο πελάτης σας.

**Τα μυστικά μένουν στη θέση τους.** Κανένα εργαλείο δεν επιστρέφει το μυστικό πεδίο ενός διαπιστευτηρίου σε κανένα κλειδί. Ένα διαπιστευτήριο που δημιουργείται μέσω MCP έχει τα μυστικά του σφραγισμένα στο θησαυροφυλάκιο μόλις φτάσουν. Το `get_credential` είναι η ίδια προβολή χωρίς μυστικά που έχει η φόρμα επεξεργασίας.

**Οι διακόπτες ανήκουν στην ανάπτυξη.** Δύο ρυθμίσεις βρίσκονται στο περιβάλλον όπου ξεκινά ο διακομιστής, πέρα από την εμβέλεια οποιασδήποτε κλήσης API ή πράκτορα:

| Ρύθμιση | Προεπιλογή | Τι κάνει |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Με `false` το `/mcp` δεν υπάρχει. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Με `false` κάθε εργαλείο που αλλάζει οτιδήποτε αρνείται, και όσα διαβάζουν εξακολουθούν να λειτουργούν. |

Το `PATCH /settings` δεν γνωρίζει κανένα από τα δύο, οπότε ένας πράκτορας που μπορεί να επεξεργαστεί τις ρυθμίσεις εξακολουθεί να μην μπορεί να ενεργοποιήσει ξανά τις εγγραφές.

**Δεν γράφει ποτέ σε εξοπλισμό.** Το `run_workflow` ξεκινά μια πραγματική εκτέλεση, και ό,τι κάνουν τα βήματά της στα συστήματα που καλούν εξαρτάται από τα βήματα. Οτιδήποτε κινεί μια βαλβίδα ή αλλάζει ένα σημείο ρύθμισης περνά από τα Safe writes του HotLoop. Ο έλεγχος αυτής της πύλης το βλέπει, όποιος κι αν ξεκίνησε τη ροή εργασίας.

### Τι λέει το αρχείο καταγραφής ελέγχου

Δύο γραμμές για μια εγγραφή. Η δική της γραμμή της διαδρομής έχει τον πράκτορα ως ενεργό, με τύπο `mcp`, το κλειδί, ποιανού είναι και τον πελάτη:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Και μία γραμμή του εργαλείου, με την αιτιολογία, που γράφεται είτε η διαδρομή είπε ναι είτε αρνήθηκε:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

Το `list_audit` με `action=mcp.write` είναι κάθε αλλαγή που έκανε ένας πράκτορας και γιατί.

### Τα εργαλεία

Κάθε γραμμή είναι πραγματική διαδρομή και η άδεια που ζητά αυτή η διαδρομή. Μια δοκιμή κρατά τον πίνακα πιστό και στα δύο. Μια άδεια είναι άδεια έργου, που ελέγχεται στο έργο όπου βρίσκεται το αντικείμενο, ή άδεια εγκατάστασης, που την κατέχουν ιδιοκτήτες και διαχειριστές. Κάθε συνδεδεμένο κλειδί μπορεί να ζητήσει όσες επισημαίνονται έτσι.

Τα εργαλεία με σώμα παίρνουν ένα `body`, το ίδιο JSON που παίρνει το REST API. Το `describe_tool_body` δίνει το σχήμα οποιουδήποτε εργαλείου, ώστε η πρώτη κλήση να είναι σωστή.

| Εργαλείο | Διαδρομή | Δικαίωμα | Είδος |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `whoami` | `GET /api/v1/me` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_permissions` | `GET /api/v1/permissions` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_roles` | `GET /api/v1/roles` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `get_role` | `GET /api/v1/roles/{role}` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_projects` | `GET /api/v1/projects` | `project.read` | ανάγνωση |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | ανάγνωση |
| `create_project` | `POST /api/v1/projects` | `project.create` | εγγραφή |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | εγγραφή |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | εγγραφή |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | ανάγνωση |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | εγγραφή |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | εγγραφή |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | ανάγνωση |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | ανάγνωση |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | ανάγνωση |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | εγγραφή |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | εγγραφή |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | εγγραφή |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | εγγραφή |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | εγγραφή |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | εγγραφή |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | εγγραφή |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | εγγραφή |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | ανάγνωση |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | ανάγνωση |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | ανάγνωση |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | εγγραφή |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | εγγραφή |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | ανάγνωση |
| `list_expression_functions` | `GET /api/v1/expression/functions` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_step_types` | `GET /api/v1/step-types` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | ανάγνωση |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | εγγραφή |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | εγγραφή |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | εγγραφή |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | ανάγνωση |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | εγγραφή |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | εγγραφή |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | εγγραφή |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | ανάγνωση |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | ανάγνωση |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | ανάγνωση |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | ανάγνωση |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | ανάγνωση |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | ανάγνωση |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | εγγραφή |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | ανάγνωση |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | εγγραφή |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | ανάγνωση |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | εγγραφή |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | εγγραφή |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | ανάγνωση |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | εγγραφή |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | ανάγνωση |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | ανάγνωση |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | εγγραφή |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | εγγραφή |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | εγγραφή |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | εγγραφή |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | εγγραφή |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | εγγραφή |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | εγγραφή |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | εγγραφή |
| `list_credential_types` | `GET /api/v1/credential-types` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | ανάγνωση |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | ανάγνωση |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | εγγραφή |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | εγγραφή |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | εγγραφή |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | εγγραφή |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | εγγραφή |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | εγγραφή |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | εγγραφή |
| `create_role` | `POST /api/v1/roles` | `role.manage` | εγγραφή |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | εγγραφή |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | εγγραφή |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | εγγραφή |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | εγγραφή |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | εγγραφή |
| `list_secret_providers` | `GET /api/v1/secret-providers` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | εγγραφή |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | ανάγνωση |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | εγγραφή |
| `list_keys` | `GET /api/v1/api-keys` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | εγγραφή |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | ανάγνωση |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | εγγραφή |
| `list_users` | `GET /api/v1/users` | `user.manage` | ανάγνωση |
| `create_user` | `POST /api/v1/users` | `user.manage` | εγγραφή |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | εγγραφή |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | εγγραφή, μόνο ιδιοκτήτης |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | ανάγνωση |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | ανάγνωση |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | ανάγνωση |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | εγγραφή |
| `describe_tool_body` | δεν είναι διαδρομή: το σχήμα JSON που δέχεται το σώμα ενός εργαλείου | οποιοδήποτε κλειδί συνδεδεμένου χρήστη | ανάγνωση |

### Διαδρομές που χρειάζονται συνδεδεμένο άτομο

Δέκα διαδρομές απορρίπτουν μόνες τους ένα κλειδί, επειδή θέλουν συνδεδεμένο άτομο, και ο διακομιστής MCP το λέει. Φτιάχνουν ένα κλειδί API, φτιάχνουν ένα κλειδί λογαριασμού υπηρεσίας, φτιάχνουν ένα διακριτικό SCIM, προσθέτουν, αλλάζουν και διαγράφουν έναν εξωτερικό πάροχο μυστικών, προσθέτουν, αλλάζουν και διαγράφουν έναν προορισμό αρχείων καταγραφής και ορίζουν τον δικό του κωδικό ενός ατόμου. Ένα κλειδί που μπορεί να κόβει κλειδιά, ή να αλλάζει πού στέλνεται το αρχείο καταγραφής ελέγχου, είναι διαρρεύσαν κλειδί που κρατά τον εαυτό του ζωντανό. Καθένα θα ήταν ένα εργαλείο που θα απαντούσε πάντα μόνο «δεν επιτρέπεται», οπότε κανένα δεν προσφέρεται. Όλα τα υπόλοιπα είναι εργαλείο. Εργαλεία απαριθμούν τους προορισμούς αρχείων καταγραφής, τους παρόχους μυστικών και τα διακριτικά SCIM, ανακαλούν ένα διακριτικό SCIM, δοκιμάζουν έναν πάροχο ή έναν προορισμό, απαριθμούν και ανακαλούν κλειδιά και ανοίγουν το δοκιμαστικό webhook μιας ροής εργασίας. Ένα άλλο ξεκινά μια σύνδεση OAuth2 και επιστρέφει τη διεύθυνση που ανοίγει μετά ένα άτομο. Ένα κλειδί μπορεί να ανακαλέσει τον εαυτό του, που είναι το πρώτο που πρέπει να μπορεί να κάνει ο κάτοχος ενός διαρρεύσαντος κλειδιού.

Το `/api/v1/openapi.json` δεν είναι εργαλείο: το `describe_tool_body` δίνει τα σώματα.

## Το Cascade ως πελάτης MCP

Ένα βήμα πράκτορα μπορεί να καλέσει εργαλεία σε εξωτερικούς διακομιστές MCP, όπως ενός ιστορικού, ενός CMMS, ενός προμηθευτή ή ενός που τρέχει η δική σας ομάδα. Έρχεται ενεργοποιημένο, χωρίς τίποτα να αλλάξετε. Το βήμα είναι `ai.agent`, «AI: run an agent». Τα εργαλεία του έρχονται σε δύο είδη δίπλα δίπλα: άλλες ροές εργασίας στο ίδιο έργο, όπως πριν, και τα εργαλεία των διακομιστών MCP που του προσθέτετε.

Μιλά streamable HTTP, και το παλαιότερο HTTP+SSE για διακομιστές που δεν έχουν μετακινηθεί. Χρησιμοποιεί τις εκδόσεις πρωτοκόλλου που μιλά ο ίδιος ο διακομιστής του Cascade, οπότε ο πελάτης προσφέρει τη νεότερη, 2026-07-28, και καταλήγει στη νεότερη που έχει και ο διακομιστής, μέχρι το 2024-11-05. Η χειραψία και κάθε κλήση γίνονται μέσω TLS. Ο πελάτης προτιμά την ισχυρότερη μετακβαντική ανταλλαγή κλειδιών, ML-KEM-1024 με P-384, και υποχωρεί σε κλασική μόνο για διακομιστή που δεν την προσφέρει.

### Ένας διακομιστής είναι διαπιστευτήριο

Δημιουργήστε ένα διαπιστευτήριο τύπου **MCP server** (`mcpServer`), στον επεξεργαστή στο Credentials ή μέσω του API. Είναι διαπιστευτήριο όπως κάθε άλλο. Σφραγίζεται στο θησαυροφυλάκιο, φυλάσσεται σε έργο και μοιράζεται σε άλλα έργα για να χρησιμοποιείται και να μη διαβάζεται ποτέ εκεί. Διαβάζεται και γράφεται από τον επεξεργαστή, το REST API και τον ίδιο τον διακομιστή MCP του Cascade, και σβήνεται από οτιδήποτε αποθηκεύει ή καταγράφει μια εκτέλεση.

| Πεδίο | Τι είναι |
|---|---|
| `url` | Η διεύθυνση του διακομιστή, όπως `https://mcp.plant.example/mcp`. Απαιτείται. |
| `transport` | `streamable` (η προεπιλογή) ή `sse`. |
| `token` | Το διακριτικό. Σφραγισμένο. Πηγαίνει στο `Authorization` ως bearer token, εκτός αν ξεκινά ήδη με δικό του σχήμα (`Basic ...`). |
| `header` | Μια διαφορετική κεφαλίδα για το διακριτικό, όπως `X-Api-Key`. |
| `headers` | Περισσότερες κεφαλίδες, ένα `Name: value` ανά γραμμή. Σφραγισμένες, επειδή η δεύτερη κεφαλίδα ενός διακομιστή είναι συνήθως επίσης κλειδί. |
| `caCert` | Ένα πιστοποιητικό CA σε PEM, για διακομιστή του οποίου το πιστοποιητικό προέρχεται από δική σας αρχή. Χωρίς αυτό, ο διακομιστής πρέπει να είναι κάποιος που το σύστημα ήδη εμπιστεύεται. |

Η διεύθυνση πρέπει να είναι `https`. Το απλό `http` γίνεται δεκτό μόνο προς αυτό το μηχάνημα ή μια διεύθυνση ιδιωτικού δικτύου. Ένα διακριτικό σε καθαρό κείμενο σε δίκτυο εργοστασίου είναι ακριβώς αυτό που το TLS υπάρχει για να αποτρέψει. Τίποτα δεν φέρει όνομα χρήστη και κωδικό στη διεύθυνση, γιατί γι' αυτό υπάρχει το πεδίο του διακριτικού.

Η σύνδεση βγαίνει μέσω της πολιτικής εξόδου, όπως κάθε κλήση που κάνει μια ροή εργασίας. Ένας διακομιστής σε ιδιωτική ή τοπική διεύθυνση προσεγγίζεται αφού ένας διαχειριστής ανοίξει αυτή τη διεύθυνση στο `HOTLOOP_CASCADE_EGRESS_ALLOW`, και μέχρι τότε το σφάλμα το λέει. Το Cascade δεν προσφέρει τη μεταφορά `stdio`, που ξεκινά ένα πρόγραμμα στο μηχάνημα όπου βρίσκεται ο πελάτης. Η εικόνα του Cascade είναι ένα στατικό πρόγραμμα χωρίς τίποτα για να ξεκινήσει κάποιο άλλο, και το δικαίωμα επεξεργασίας μιας ροής εργασίας δεν είναι δικαίωμα εκτέλεσης εντολής στον διακομιστή.

### Επιλογή εργαλείων

Στη ρύθμιση **Διακομιστές MCP** του βήματος, κάθε διακομιστής είναι μια καταχώριση:

```yaml
- name: Ask
  type: ai.agent
  version: 1
  params:
    prompt: "Why is oven {{ item.json.oven }} slow to heat? Look before you decide."
    mcp:
      - name: plant
        tools: [read_tag, list_alarms, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: "<the AI model credential>"
    "mcp:plant": "<the MCP server credential>"
```

- `name` είναι το πώς λέγεται ο διακομιστής στο βήμα. Τα εργαλεία του φτάνουν στο μοντέλο ως `plant__read_tag`. Το πρόθεμα είναι το όνομα του διακομιστή, δύο κάτω παύλες και το όνομα του εργαλείου, ώστε δύο διακομιστές να μπορούν να έχουν εργαλείο με το ίδιο όνομα και το μοντέλο να τα ξεχωρίζει. Ο ίδιος ο διακομιστής είναι το διαπιστευτήριο στη θέση `mcp:plant`, και ένα βήμα με καταχώριση και χωρίς διαπιστευτήριο γι' αυτήν δεν αποθηκεύεται.
- `tools` είναι `all`, ή μια λίστα με τα ονόματα εργαλείων που μπορεί να χρησιμοποιήσει ο πράκτορας. Ένα εργαλείο που δεν έχει επιλεγεί δεν προσφέρεται, και ένα μοντέλο που το ζητά παρ' όλα αυτά ενημερώνεται ότι δεν υπάρχει τέτοιο εργαλείο, ενώ ο διακομιστής δεν ερωτάται ποτέ. Ο επεξεργαστής απαριθμεί ό,τι προσφέρει τώρα ο διακομιστής. Το κουμπί **Refresh** συνδέεται και ρωτά ξανά, και κάθε εργαλείο έχει ένα πλαίσιο επιλογής. Η ίδια λίστα είναι `POST /api/v1/credentials/{credential}/mcp-tools`, και είναι επίσης το εργαλείο `list_mcp_tools` του ίδιου του διακομιστή του Cascade. Τα εργαλεία ενός διακομιστή διαβάζονται κάθε φορά που τρέχει το βήμα, οπότε ένα εργαλείο που πρόσθεσε ο διακομιστής εμφανίζεται με `all` και ένα που αφαίρεσε παύει να προσφέρεται.
- `approve` είναι `none` (η προεπιλογή), `all`, `writes`, ή μια λίστα ονομάτων εργαλείων. Το `writes` σημαίνει κάθε εργαλείο που ο διακομιστής δεν σημειώνει ως μόνο για ανάγνωση. Είναι ο τρόπος με τον οποίο ένας διακομιστής λέει ότι ένα εργαλείο αλλάζει κάτι. Ένας διακομιστής μπορεί να κάνει λάθος σε αυτό, γι' αυτό η ρύθμιση είναι δική σας και όχι του διακομιστή.
- Σε έναν πράκτορα προσφέρονται το πολύ 128 εργαλεία, ροές εργασίας και διακομιστές μαζί, και έως 8 διακομιστές. Ένα μοντέλο που παίρνει εκατοντάδες εργαλεία επιλέγει χειρότερα, και κάθε ένα πληρώνεται σε κάθε γύρο. Επιλέξτε τα εργαλεία που χρειάζεται αντί για `all` σε έναν μεγάλο διακομιστή.

### Εγκρίσεις

Μια κλήση σε εργαλείο ρυθμισμένο να περιμένει σταματά τον πράκτορα όπως ένα βήμα **Ask for approval**. Είναι ο ίδιος μηχανισμός. Η εκτέλεση παρκάρεται στη βάση δεδομένων και δεν κοστίζει worker, και εμφανίζεται στη λίστα εγκρίσεων και στον σύνδεσμο έγκρισης της εκτέλεσης. Αυτός που εγκρίνει βλέπει ποιο εργαλείο, σε ποιον διακομιστή, με ακριβώς τα ορίσματα που έδωσε το μοντέλο. Εγκρίνετε, και η κλήση γίνεται και η απάντησή της πηγαίνει πίσω στο μοντέλο. Απορρίψτε, και το μοντέλο ενημερώνεται ότι ένα άτομο το αρνήθηκε, με το σχόλιο αν έγραψε κάποιο. Ο διακομιστής δεν ερωτάται ποτέ, οπότε τίποτα δεν καλείται ποτέ με ένα όχι.

Τρεις ακόμη ρυθμίσεις του βήματος λένε ποιος απαντά:

| Ρύθμιση | Σημασία |
|---|---|
| `approvalIdentity` | `name` (ο εγκρίνων πληκτρολογεί το όνομά του, η προεπιλογή) ή `account` (συνδέεται στο Cascade και η εγγραφή αναφέρει τον λογαριασμό του). |
| `approvers` | Για `account`: οι διευθύνσεις email που μπορούν να απαντήσουν. Κενό επιτρέπει σε οποιοδήποτε συνδεδεμένο άτομο να απαντήσει. |
| `approvalTimeout` | Πόσο να περιμένει. Κενό περιμένει όσο χρειαστεί. Όταν περάσει, η κλήση απορρίπτεται και το μοντέλο ενημερώνεται ότι κανείς δεν απάντησε· ο πράκτορας συνεχίζει και η εκτέλεση δεν αποτυγχάνει. |

Όταν ένας γύρος ζητά πολλά εργαλεία που περιμένουν, ο εγκρίνων ερωτάται για αυτά ένα ένα. Οι ροές εργασίας που ζήτησε το μοντέλο στον ίδιο γύρο εκτελούνται πρώτες.

### Κλήση ενός εργαλείου από μια ροή εργασίας

Το βήμα **MCP: call a tool** (`mcp.call`) είναι η ίδια σύνδεση χωρίς μοντέλο. Η ροή εργασίας λέει ποιο εργαλείο και με τι, και η απάντηση μπαίνει στο στοιχείο:

```yaml
- name: Read the oven
  type: mcp.call
  version: 1
  params:
    tool: read_tag
    arguments: {tag: "{{ item.json.oven }}.temp"}
  credentials:
    server: "<the MCP server credential>"
```

Η απάντηση βρίσκεται κάτω από το `mcp`, ή το πεδίο που ονομάζει το `into`. Περιέχει `text`, `server`, `tool` και `json` όταν το κείμενο είναι αντικείμενο ή λίστα JSON. Ένα εργαλείο που αποτυγχάνει σταματά το βήμα με το δικό του μήνυμα. Ο χειρισμός σφαλμάτων του βήματος λειτουργεί όπως σε κάθε άλλο. Όταν ένα άτομο πρέπει πρώτα να πει ναι, βάλτε μπροστά ένα βήμα **Αίτηση έγκρισης**. Η κλήση είναι μια γραμμή στο αρχείο ελέγχου, όπως αυτή ενός πράκτορα.

### Το αρχείο καταγραφής ελέγχου

Κάθε εξωτερική κλήση είναι μια γραμμή, είτε έγινε, είτε απορρίφθηκε, είτε απέτυχε:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

Το `outcome` είναι `ok`, `approved` (έγινε μετά από ένα ναι), `rejected`, `expired`, `tool_error` (ο διακομιστής εκτέλεσε το εργαλείο και το εργαλείο απέτυχε) ή `failed` (ο διακομιστής δεν ήταν προσβάσιμος). Η γραμμή ονομάζει τα ορίσματα και ποτέ τις τιμές τους, επειδή ένα όρισμα μπορεί να είναι οτιδήποτε κρατούσε το στοιχείο. Η ίδια η απάντηση της έγκρισης είναι επίσης δική της γραμμή, `approval.approved` ή `approval.rejected`, με το ποιος. Κάθε άνοιγμα του διαπιστευτηρίου είναι γραμμή `credential.used`, οπότε το αρχείο καταγραφής απαντά ποιος άλλαξε τι σε ποιον διακομιστή και ποιος είπε ναι. Η απαρίθμηση των εργαλείων ενός διακομιστή από τον επεξεργαστή ή το API γράφει `mcp.tools_listed`.

### Τι λέγεται στο μοντέλο

Η απάντηση ενός εργαλείου επιστρέφει ως κείμενο, κομμένη στα 32 KB. Το περιεχόμενο κειμένου περνά ως έχει· μια εικόνα, ένας ήχος ή ένα blob ονομάζεται και αφήνεται έξω. Ένα εργαλείο που αποτυγχάνει επιστρέφει ως σφάλμα που το μοντέλο μπορεί να παρακάμψει, και το ίδιο ισχύει για διακομιστή που είναι εκτός λειτουργίας ή κλήση που λήγει, μετά από δύο λεπτά, και το βήμα συνεχίζει. Ένας διακομιστής που δεν προσεγγίζεται στην αρχή ενός γύρου, ή που απορρίπτει το διαπιστευτήριο, αποτυγχάνει το βήμα με τον λόγο, και ο λόγος δεν περιέχει ποτέ το διακριτικό.

### Παίξτε με ασφάλεια

Το Cascade δεν γράφει ποτέ σε εξοπλισμό, και ένα εξωτερικό εργαλείο δεν είναι εξαίρεση που κάνει μόνο του. Ένα εργαλείο που κινεί μια βαλβίδα ανήκει στον διακομιστή, και το `approve` είναι ο τρόπος να βάλετε ένα άτομο μπροστά του. Οι εξωτερικές απαντήσεις είναι δεδομένα και όχι οδηγίες, και ένα μοντέλο που διαβάζει την απάντηση ενός εργαλείου μπορεί να παρασυρθεί από αυτήν. Δώστε λοιπόν σε έναν πράκτορα τα εργαλεία που χρειάζεται η δουλειά του, ρυθμίστε να περιμένουν όσα αλλάζουν κάτι και αφήστε το αρχείο καταγραφής ελέγχου να είναι αυτό που διαβάζετε μετά.
