---
title: "Ο διακομιστής MCP"
description: "Το Cascade έχει διακομιστή MCP που διαβάζει και γράφει: 91 εργαλεία, καθένα διαδρομή του API με δικό του χειριστή, δικαίωμα, αιτιολογία και γραμμή ελέγχου."
---

Το MCP λειτουργεί και προς τις δύο κατευθύνσεις στο Cascade. Αυτή η σελίδα έχει τα δύο μισά. Ο [διακομιστής](#ο-διακομιστής) είναι εκεί όπου ένας πράκτορας συνδέεται στο Cascade. Ο [πελάτης](#το-cascade-ως-πελάτης-mcp) είναι εκεί όπου ένα βήμα πράκτορα μέσα σε μια ροή εργασίας καλεί εργαλεία σε διακομιστές MCP που τρέχει κάποιος άλλος.

## Ο διακομιστής

Το Cascade έχει διακομιστή MCP, και διαβάζει και γράφει. Παραδίδεται ενεργοποιημένος, στο `/mcp`, στην ίδια διεύθυνση με το API και τον επεξεργαστή, και ένας πράκτορας που συνδέεται σε αυτόν μπορεί να κάνει ό,τι μπορεί το άτομο πίσω από το κλειδί του και τίποτα παραπάνω. Δεν υπάρχει λειτουργία μόνο ανάγνωσης να παρακάμψετε, γιατί ένας διακομιστής που ένας πράκτορας μπορεί να κοιτάζει και να μην αγγίζει είναι σελίδα κατάστασης, και έχετε ήδη μία.

106 εργαλεία, και καθένα είναι διαδρομή του REST API. Μια κλήση δεν πηγαίνει δίπλα στη διαδρομή, περνά μέσα από αυτήν: ο χειριστής της ίδιας της διαδρομής ελέγχει την άδεια, επικυρώνει το σώμα, κάνει την αλλαγή και γράφει τη γραμμή ελέγχου. Τίποτα δεν αντιγράφηκε στον διακομιστή MCP ώστε να αποκλίνει, και τίποτα δεν έμεινε έξω ώστε να παρακαμφθεί.

Τι σημαίνει αυτό για εσάς: αν μια ροή εργασίας, ένα διαπιστευτήριο, ένα έργο ή ένας χρήστης είναι κάτι που μπορείτε να αλλάξετε από τον επεξεργαστή, ένας πράκτορας με το κλειδί σας μπορεί να το αλλάξει κι αυτός, με τα όρια του ρόλου σας, και το αρχείο ελέγχου λέει ότι ήταν πράκτορας και ποιος.

### Σύνδεση

Φτιάξτε ένα κλειδί. Στον επεξεργαστή βρίσκεται στον λογαριασμό σας, ή με το API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Το διακριτικό επιστρέφεται μία φορά και ξεκινά με `hlc_`. Ένα κλειδί κάνει ό,τι θα μπορούσε ο κάτοχός του, περιορισμένο στα πεδία εφαρμογής του: δώστε σε έναν πράκτορα `["workflow.read","execution.read"]` και μπορεί να κοιτάζει χωρίς να αγγίζει. Ένα κλειδί λογαριασμού υπηρεσίας (ένα έργο, ένας ρόλος, φτιαγμένο από διαχειριστή του έργου) λειτουργεί με τον ίδιο τρόπο και είναι το σωστό κλειδί για μια μόνιμη ενσωμάτωση.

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

Ένα αίτημα χωρίς κλειδί, με λάθος, ανακληθέν ή ληγμένο κλειδί, ή με κλειδί χρήστη που έχει απενεργοποιηθεί, παίρνει 401 πριν φτάσει σε εργαλείο, και ένα κλειδί που ανακαλείται στη μέση μιας συνεδρίας παύει να λειτουργεί στην επόμενη κλήση του.

### Οι κανόνες

**Τα δικαιώματα είναι της διαδρομής.** Το `whoami` λέει ποια έργα μπορεί να δει το κλειδί και τον ρόλο του σε καθένα. Ένα εργαλείο που το κλειδί δεν επιτρέπεται να χρησιμοποιήσει απορρίπτεται με την αιτιολογία της ίδιας της διαδρομής: 403 για δικαίωμα που του λείπει, 404 για κάτι που δεν μπορεί να δει, που είναι η ίδια απάντηση με του REST API. Είναι απόφαση, όχι βλάβη να παρακαμφθεί.

**Μια εγγραφή θέλει αιτιολογία.** Κάθε εργαλείο που αλλάζει κάτι παίρνει ένα `reason` και αρνείται χωρίς αυτό. Γράφεται στο αρχείο ελέγχου με το κλειδί σας και το όνομα που έδωσε στον εαυτό του ο πελάτης σας.

**Τα μυστικά μένουν στη θέση τους.** Κανένα εργαλείο δεν επιστρέφει το μυστικό πεδίο ενός διαπιστευτηρίου, σε κανένα κλειδί, και ένα διαπιστευτήριο που δημιουργείται μέσω MCP έχει τα μυστικά του σφραγισμένα στο θησαυροφυλάκιο μόλις φτάσουν. Το `get_credential` είναι η ίδια προβολή χωρίς μυστικά που έχει η φόρμα επεξεργασίας.

**Οι διακόπτες ανήκουν στην ανάπτυξη.** Δύο ρυθμίσεις, στο περιβάλλον όπου ξεκινά ο διακομιστής, που καμία κλήση API και κανένας πράκτορας δεν μπορεί να αλλάξει:

| Ρύθμιση | Προεπιλογή | Τι κάνει |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Με `false` το `/mcp` δεν υπάρχει. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Με `false` κάθε εργαλείο που αλλάζει οτιδήποτε αρνείται, και όσα διαβάζουν εξακολουθούν να λειτουργούν. |

Το `PATCH /settings` δεν γνωρίζει κανένα από τα δύο, οπότε ένας πράκτορας που μπορεί να επεξεργάζεται τις ρυθμίσεις δεν μπορεί παρ' όλα αυτά να ενεργοποιήσει ξανά τις εγγραφές.

**Δεν γράφει ποτέ στον εξοπλισμό.** Το `run_workflow` ξεκινά μια πραγματική εκτέλεση, και ό,τι κάνουν τα βήματά της στα συστήματα που καλούν εξαρτάται από τα βήματα. Ό,τι κινεί μια βαλβίδα ή αλλάζει μια τιμή ρύθμισης περνά από το Safe writes του HotLoop, ώστε ο έλεγχός του να το βλέπει όποιος κι αν ξεκίνησε τη ροή εργασίας.

### Τι λέει το αρχείο καταγραφής ελέγχου

Δύο γραμμές για μια εγγραφή. Η γραμμή της ίδιας της διαδρομής έχει τον πράκτορα ως ενεργούντα, με τύπο `mcp`, το κλειδί, ποιανού είναι και τον πελάτη:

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

Κάθε γραμμή είναι πραγματική διαδρομή και το δικαίωμα που ζητά αυτή η διαδρομή, και μια δοκιμή κρατά τον πίνακα πιστό και στα δύο. Ένα δικαίωμα είναι δικαίωμα έργου (ελέγχεται στο έργο όπου βρίσκεται το αντικείμενο) ή εγκατάστασης (ιδιοκτήτες και διαχειριστές). Κάθε κλειδί συνδεδεμένου χρήστη μπορεί να ζητήσει όσα σημειώνονται έτσι.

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

Δέκα διαδρομές απορρίπτουν μόνες τους ένα κλειδί, επειδή θέλουν συνδεδεμένο άτομο, και ο διακομιστής MCP δεν προσποιείται το αντίθετο: δημιουργία κλειδιού API, δημιουργία κλειδιού λογαριασμού υπηρεσίας, δημιουργία διακριτικού SCIM, προσθήκη, αλλαγή και διαγραφή εξωτερικού παρόχου μυστικών, προσθήκη, αλλαγή και διαγραφή προορισμού αρχείων καταγραφής, και ο δικός κωδικός ενός ατόμου. Ένα κλειδί που θα μπορούσε να κόβει κλειδιά ή να αλλάζει πού στέλνεται το αρχείο ελέγχου είναι διαρρεύσαν κλειδί που μπορεί να κρατά τον εαυτό του ζωντανό. Καθεμία από αυτές θα ήταν εργαλείο που θα απαντούσε πάντα μόνο «δεν επιτρέπεται», οπότε καμία δεν προσφέρεται. Όλα τα υπόλοιπα είναι εργαλείο: λίστα προορισμών αρχείων καταγραφής, παρόχων μυστικών και διακριτικών SCIM, ανάκληση διακριτικού SCIM, δοκιμή παρόχου ή προορισμού, λίστα και ανάκληση κλειδιών, άνοιγμα του δοκιμαστικού webhook μιας ροής εργασίας και έναρξη σύνδεσης OAuth2, που επιστρέφει τη διεύθυνση που ανοίγει έπειτα ένα άτομο. Ένα κλειδί μπορεί να ανακαλέσει τον εαυτό του, που είναι το πρώτο που πρέπει να μπορεί να κάνει ο κάτοχος ενός διαρρεύσαντος κλειδιού.

Το `/api/v1/openapi.json` δεν είναι εργαλείο: το `describe_tool_body` δίνει τα σώματα.

## Το Cascade ως πελάτης MCP

Ένα βήμα πράκτορα μπορεί να καλεί εργαλεία σε εξωτερικούς διακομιστές MCP. Μπορεί να είναι ενός ιστορικού, ενός CMMS, ενός προμηθευτή ή ενός που τρέχει η δική σας ομάδα. Έρχεται ενεργό, χωρίς τίποτα να ανάψει. Το βήμα είναι το `ai.agent`, «AI: run an agent». Τα εργαλεία του είναι πλέον δύο ειδών δίπλα δίπλα. Το ένα είναι άλλες ροές εργασίας του ίδιου έργου, όπως πριν. Τα άλλα είναι τα εργαλεία των διακομιστών MCP που του προσθέτετε.

Μιλά streamable HTTP, και το παλαιότερο HTTP+SSE για διακομιστές που δεν έχουν περάσει ακόμη. Χρησιμοποιεί τις εκδόσεις πρωτοκόλλου που μιλά ο ίδιος ο διακομιστής του Cascade. Ο πελάτης προσφέρει τη νεότερη, 2026-07-28. Καταλήγει στη νεότερη που έχει και ο διακομιστής, μέχρι το 2024-11-05. Η χειραψία και κάθε κλήση τρέχουν πάνω από TLS. Ο πελάτης προτιμά την ισχυρότερη μετακβαντική ανταλλαγή κλειδιών, ML-KEM-1024 με P-384. Πέφτει στην κλασική μόνο για διακομιστή που δεν την προσφέρει.

### Ένας διακομιστής είναι διαπιστευτήριο

Δημιουργήστε ένα διαπιστευτήριο τύπου **Διακομιστής MCP** (`mcpServer`), στον επεξεργαστή στα Διαπιστευτήρια ή μέσω του API. Είναι διαπιστευτήριο όπως κάθε άλλο. Είναι σφραγισμένο στο θησαυροφυλάκιο και φυλάσσεται σε ένα έργο. Μπορεί να μοιραστεί σε άλλα έργα για να χρησιμοποιηθεί, χωρίς να διαβαστεί ποτέ εκεί. Διαβάζεται και γράφεται από τον επεξεργαστή, το REST API και τον ίδιο τον διακομιστή MCP του Cascade. Αφαιρείται από ό,τι αποθηκεύει ή καταγράφει μια εκτέλεση.

| Πεδίο | Τι είναι |
|---|---|
| `url` | Η διεύθυνση του διακομιστή, όπως `https://mcp.plant.example/mcp`. Απαιτείται. |
| `transport` | `streamable` (η προεπιλογή) ή `sse`. |
| `token` | Το διακριτικό. Σφραγισμένο. Πηγαίνει στο `Authorization` ως bearer token, εκτός αν ξεκινά ήδη με δικό του σχήμα (`Basic ...`). |
| `header` | Μια διαφορετική κεφαλίδα για το διακριτικό, όπως `X-Api-Key`. |
| `headers` | Περισσότερες κεφαλίδες, ένα `Name: value` ανά γραμμή. Σφραγισμένες, επειδή η δεύτερη κεφαλίδα ενός διακομιστή είναι συνήθως επίσης κλειδί. |
| `caCert` | Ένα πιστοποιητικό CA σε PEM, για διακομιστή του οποίου το πιστοποιητικό προέρχεται από δική σας αρχή. Χωρίς αυτό, ο διακομιστής πρέπει να είναι κάποιος που το σύστημα ήδη εμπιστεύεται. |

Η διεύθυνση πρέπει να είναι `https`. Το απλό `http` γίνεται δεκτό μόνο προς αυτό το μηχάνημα ή μια διεύθυνση ιδιωτικού δικτύου. Ένα διακριτικό σε καθαρό κείμενο σε δίκτυο εργοστασίου είναι ακριβώς αυτό που το TLS υπάρχει για να αποτρέψει. Τίποτα δεν μεταφέρει όνομα χρήστη και κωδικό στη διεύθυνση: γι' αυτό υπάρχει το πεδίο του διακριτικού.

Η σύνδεση βγαίνει μέσω της πολιτικής εξόδου, όπως κάθε κλήση μιας ροής εργασίας. Ένας διαχειριστής ανοίγει μια ιδιωτική ή τοπική διεύθυνση στο `HOTLOOP_CASCADE_EGRESS_ALLOW`. Τότε ένας διακομιστής εκεί είναι προσβάσιμος. Μέχρι τότε, το σφάλμα το λέει. Ένας διακομιστής `stdio` προσεγγίζεται μέσω του μετώπου HTTP του. Η εικόνα του Cascade είναι ένα στατικό πρόγραμμα. Το δικαίωμα επεξεργασίας μιας ροής εργασίας δεν είναι ποτέ δικαίωμα εκτέλεσης εντολής στον διακομιστή.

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

- `name` είναι το όνομα με το οποίο καλείται ο διακομιστής στο βήμα. Τα εργαλεία του φτάνουν στο μοντέλο ως `plant__read_tag`. Είναι το όνομα του διακομιστή, δύο κάτω παύλες και το όνομα του εργαλείου. Έτσι δύο διακομιστές μπορούν να έχουν εργαλείο με το ίδιο όνομα, και ένα μοντέλο μπορεί να τα ξεχωρίσει. Ο ίδιος ο διακομιστής είναι το διαπιστευτήριο στην υποδοχή `mcp:plant`. Ένα βήμα με καταχώριση και χωρίς διαπιστευτήριο για αυτήν δεν αποθηκεύεται.
- `tools` είναι `all`, ή μια λίστα με τα ονόματα εργαλείων που μπορεί να χρησιμοποιήσει ο πράκτορας. Ένα εργαλείο που δεν έχει επιλεγεί δεν προσφέρεται. Σε ένα μοντέλο που το ζητά παρ' όλα αυτά λέγεται ότι δεν υπάρχει τέτοιο εργαλείο. Ο διακομιστής δεν ερωτάται ποτέ. Ο επεξεργαστής απαριθμεί ό,τι προσφέρει τώρα ο διακομιστής. Το κουμπί **Ανανέωση** συνδέεται και ρωτά ξανά. Κάθε εργαλείο έχει ένα πλαίσιο επιλογής. Η ίδια λίστα είναι το `POST /api/v1/credentials/{credential}/mcp-tools`. Είναι επίσης το εργαλείο `list_mcp_tools` του ίδιου του διακομιστή του Cascade. Τα εργαλεία ενός διακομιστή διαβάζονται κάθε φορά που τρέχει το βήμα. Ένα εργαλείο που πρόσθεσε ο διακομιστής εμφανίζεται με `all`. Ένα που αφαίρεσε παύει να προσφέρεται.
- `approve` είναι `none` (η προεπιλογή), `all`, `writes`, ή μια λίστα ονομάτων εργαλείων. Το `writes` σημαίνει κάθε εργαλείο που ο διακομιστής δεν σημειώνει ως μόνο για ανάγνωση. Είναι ο τρόπος με τον οποίο ένας διακομιστής λέει ότι ένα εργαλείο αλλάζει κάτι. Ένας διακομιστής μπορεί να κάνει λάθος σε αυτό, γι' αυτό η ρύθμιση είναι δική σας και όχι του διακομιστή.
- Σε έναν πράκτορα προσφέρονται το πολύ 128 εργαλεία, ροές εργασίας και διακομιστές μαζί, και έως 8 διακομιστές. Ένα μοντέλο που παίρνει εκατοντάδες εργαλεία επιλέγει χειρότερα. Το καθένα πληρώνεται σε κάθε γύρο. Για έναν μεγάλο διακομιστή, επιλέξτε τα εργαλεία που χρειάζεται αντί για `all`.

### Εγκρίσεις

Μια κλήση σε εργαλείο ρυθμισμένο να περιμένει σταματά τον πράκτορα όπως ένα βήμα **Αίτηση έγκρισης**. Είναι ο ίδιος μηχανισμός. Η εκτέλεση παρκάρει στη βάση δεδομένων και δεν κοστίζει κανέναν worker. Εμφανίζεται στη λίστα εγκρίσεων και στον σύνδεσμο έγκρισης της εκτέλεσης. Ο εγκρίνων βλέπει ποιο εργαλείο, σε ποιον διακομιστή, με ακριβώς τα ορίσματα που έδωσε το μοντέλο. Αν εγκρίνει, η κλήση γίνεται και η απάντησή της επιστρέφει στο μοντέλο. Αν απορρίψει, το μοντέλο ενημερώνεται ότι ένα άτομο αρνήθηκε, με το σχόλιο αν έγραψε. Ο διακομιστής δεν ερωτάται ποτέ. Τίποτα δεν καλείται ποτέ με ένα όχι.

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

Το `outcome` είναι `ok`, `approved`, `rejected`, `expired`, `tool_error` ή `failed`. Το `approved` σημαίνει ότι έγινε μετά από ένα ναι. Το `tool_error` σημαίνει ότι ο διακομιστής έτρεξε το εργαλείο και το εργαλείο απέτυχε. Το `failed` σημαίνει ότι ο διακομιστής δεν μπόρεσε να προσεγγιστεί. Η γραμμή κατονομάζει τα ορίσματα και ποτέ τις τιμές τους, επειδή ένα όρισμα μπορεί να είναι οτιδήποτε περιείχε το στοιχείο. Και η απάντηση της έγκρισης είναι δική της γραμμή, `approval.approved` ή `approval.rejected`, με το ποιος. Κάθε άνοιγμα του διαπιστευτηρίου είναι μια γραμμή `credential.used`. Έτσι το αρχείο απαντά ποιος άλλαξε τι σε ποιον διακομιστή και ποιος είπε ναι. Η απαρίθμηση των εργαλείων ενός διακομιστή από τον επεξεργαστή ή το API γράφει `mcp.tools_listed`.

### Τι λέγεται στο μοντέλο

Η απάντηση ενός εργαλείου επιστρέφει ως κείμενο, κομμένη στα 32 KB. Το περιεχόμενο κειμένου περνά ως έχει· μια εικόνα, ένας ήχος ή ένα blob κατονομάζεται και αφήνεται έξω. Ένα εργαλείο που αποτυγχάνει επιστρέφει ως σφάλμα που το μοντέλο μπορεί να παρακάμψει. Το ίδιο ισχύει για έναν διακομιστή που είναι εκτός λειτουργίας και για μια κλήση που λήγει. Μια κλήση λήγει στα δύο λεπτά. Το βήμα συνεχίζει. Ένας διακομιστής που δεν μπορεί να προσεγγιστεί στην αρχή ενός γύρου αποτυγχάνει το βήμα με τον λόγο. Το ίδιο και ένας που αρνείται το διαπιστευτήριο. Ο λόγος δεν περιέχει ποτέ το διακριτικό.

### Παίξτε με ασφάλεια

Το Cascade δεν γράφει ποτέ σε εξοπλισμό, και ένα εξωτερικό εργαλείο δεν είναι εξαίρεση που κάνει από μόνο του. Ένα εργαλείο που κινεί μια βαλβίδα ανήκει στον διακομιστή. Το `approve` είναι ο τρόπος να βάλετε ένα άτομο μπροστά του. Οι εξωτερικές απαντήσεις είναι δεδομένα και όχι οδηγίες. Ένα μοντέλο που διαβάζει την απάντηση ενός εργαλείου μπορεί να παρασυρθεί από αυτήν. Γι' αυτό δώστε σε έναν πράκτορα τα εργαλεία που χρειάζεται η δουλειά του. Βάλτε σε αναμονή όσα αλλάζουν κάτι. Και αφήστε το αρχείο ελέγχου να είναι αυτό που διαβάζετε μετά.
