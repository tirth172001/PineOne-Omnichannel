"use client"

import * as React from "react"
import { toast } from "sonner"

import { recordAudit } from "@/components/agents/operations/agent-state-store"
import { OPS_CELL, OPS_HEAD, OPS_TABLE, OpsSelect } from "@/components/agents/operations/ops-ui"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { OUTLETS } from "@/lib/agents/agent-operations"
import { Plus, Trash2, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Access for Manage agent: who on the team can use the agent and what they
// may do with it (change it, approve what it proposes, or just look), per
// outlet, plus a couple of team-wide rules. Prototype state, logged to the
// audit log as it changes.

type Role = "admin" | "approver" | "viewer"

type Member = {
  id: string
  name: string
  email: string
  role: Role
  outlet: string
  owner?: boolean
}

const ROLES: { value: Role; label: string; description: string }[] = [
  { value: "admin", label: "Admin", description: "Changes settings and connections, pauses or uninstalls the agent." },
  { value: "approver", label: "Approver", description: "Approves or rejects what the agent proposes." },
  { value: "viewer", label: "Viewer", description: "Sees cases, the chat and the audit log." },
]

const OUTLET_OPTIONS = [
  { value: "All outlets", label: "All outlets" },
  ...OUTLETS.map((outlet) => ({ value: outlet, label: outlet })),
]

const INITIAL_MEMBERS: Member[] = [
  { id: "m-1", name: "Rohan Mehta", email: "rohan@gdelectronics.in", role: "admin", outlet: "All outlets", owner: true },
  { id: "m-2", name: "Priya Shah", email: "priya@gdelectronics.in", role: "approver", outlet: "All outlets" },
  { id: "m-3", name: "Arjun Rao", email: "arjun@gdelectronics.in", role: "approver", outlet: "Bandra" },
  { id: "m-4", name: "Neha Kapoor", email: "neha@gdelectronics.in", role: "viewer", outlet: "Koramangala" },
]

function roleLabel(role: Role) {
  return ROLES.find((item) => item.value === role)?.label ?? role
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function RuleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm leading-5 font-medium text-foreground">{label}</p>
        <p className="text-sm leading-5 text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  )
}

/** Add person, in a side panel: email, role and outlets, then invite. */
function AddPersonSheet({
  onClose,
  onInvite,
}: {
  onClose: () => void
  onInvite: (person: { email: string; role: Role; outlet: string }) => void
}) {
  const [email, setEmail] = React.useState("")
  const [role, setRole] = React.useState<Role>("approver")
  const [outlet, setOutlet] = React.useState("All outlets")
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const submit = () => {
    const address = email.trim()
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter a work email address")
      return
    }
    onInvite({ email: address, role, outlet })
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Add person">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-[rgba(12,12,9,0.5)] animate-in fade-in-0 duration-200"
        onClick={onClose}
      />
      <aside className="absolute inset-y-0 right-0 flex w-[420px] max-w-full flex-col bg-card animate-in slide-in-from-right duration-200">
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-4 py-4">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base leading-6 font-medium text-foreground">Add person</h2>
            <p className="text-sm leading-5 text-muted-foreground">They’ll get an email invite to use the agent.</p>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm leading-5 font-medium text-foreground">Work email</span>
            <Input
              autoFocus
              type="email"
              placeholder="name@gdelectronics.in"
              value={email}
              aria-invalid={Boolean(error)}
              onChange={(event) => {
                setEmail(event.target.value)
                setError(null)
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit()
              }}
            />
            {error ? <span className="text-sm leading-5 text-destructive">{error}</span> : null}
          </label>

          <div className="flex flex-col gap-2">
            <span className="text-sm leading-5 font-medium text-foreground">Role</span>
            <RadioGroup value={role} onValueChange={(value) => setRole(value as Role)} className="gap-2">
              {ROLES.map((item) => (
                <label
                  key={item.value}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-md border border-border p-3 transition-colors hover:bg-muted/30",
                    role === item.value && "border-primary/60"
                  )}
                >
                  <RadioGroupItem value={item.value} className="mt-0.5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm leading-5 font-medium text-foreground">{item.label}</span>
                    <span className="text-sm leading-5 text-muted-foreground">{item.description}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-sm leading-5 font-medium text-foreground">Outlets</span>
            <OpsSelect value={outlet} options={OUTLET_OPTIONS} onChange={setOutlet} label="Outlets" className="w-full" />
            <span className="text-sm leading-5 text-muted-foreground">They’ll only see chargebacks from these outlets.</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border p-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>Send invite</Button>
        </div>
      </aside>
    </div>
  )
}

export function AgentAccess() {
  const [members, setMembers] = React.useState(INITIAL_MEMBERS)
  const [inviting, setInviting] = React.useState(false)
  const [twoApprovers, setTwoApprovers] = React.useState(true)
  const [adminsOnly, setAdminsOnly] = React.useState(true)

  const update = (id: string, patch: Partial<Member>, change: string) => {
    setMembers((list) => list.map((member) => (member.id === id ? { ...member, ...patch } : member)))
    recordAudit(change)
    toast("Saved", { id: "agent-access", description: change })
  }

  const invite = ({ email, role, outlet }: { email: string; role: Role; outlet: string }) => {
    const name = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    setMembers((list) => [...list, { id: `m-${Date.now()}`, name, email, role, outlet }])
    recordAudit(`You invited ${email} as ${roleLabel(role)}`)
    toast("Invite sent", { description: `${email} can use the agent as ${roleLabel(role)} once they accept.` })
    setInviting(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base leading-6 font-medium text-foreground">People with access</h3>
          <Button variant="outline" className="bg-background" onClick={() => setInviting(true)}>
            <Plus className="size-4" />
            Add person
          </Button>
        </div>


        <div className={OPS_TABLE}>
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr>
                <th className={OPS_HEAD}>Person</th>
                <th className={OPS_HEAD}>Role</th>
                <th className={OPS_HEAD}>Outlets</th>
                <th className={cn(OPS_HEAD, "text-right")} aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id} className="last:[&>td]:border-b-0">
                  <td className={OPS_CELL}>
                    <span className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-medium text-foreground">
                        {initials(member.name)}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-medium text-foreground">
                          {member.name}
                          {member.owner ? <span className="font-normal text-muted-foreground"> · You, owner</span> : null}
                        </span>
                        <span className="truncate text-muted-foreground">{member.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className={OPS_CELL}>
                    {member.owner ? (
                      <span className="text-foreground">Admin</span>
                    ) : (
                      <OpsSelect<Role>
                        value={member.role}
                        options={ROLES.map((role) => ({ value: role.value, label: role.label }))}
                        label={`Role for ${member.name}`}
                        onChange={(role) => update(member.id, { role }, `You made ${member.name} ${roleLabel(role)}`)}
                      />
                    )}
                  </td>
                  <td className={OPS_CELL}>
                    {member.owner ? (
                      <span className="text-foreground">All outlets</span>
                    ) : (
                      <OpsSelect
                        value={member.outlet}
                        options={OUTLET_OPTIONS}
                        label={`Outlets for ${member.name}`}
                        onChange={(outlet) =>
                          update(member.id, { outlet }, `You limited ${member.name} to ${outlet.toLowerCase() === "all outlets" ? "all outlets" : outlet}`)
                        }
                      />
                    )}
                  </td>
                  <td className={cn(OPS_CELL, "text-right")}>
                    {member.owner ? null : (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${member.name}`}
                        className="text-muted-foreground"
                        onClick={() => {
                          setMembers((list) => list.filter((item) => item.id !== member.id))
                          recordAudit(`You removed ${member.name}’s access to the agent`)
                          toast(`${member.name} no longer has access`)
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two thirds of a wide page, like the other form tabs. */}
      {inviting ? <AddPersonSheet onClose={() => setInviting(false)} onInvite={invite} /> : null}

      <section className="flex w-full flex-col gap-3 @min-[64rem]:max-w-[66%]">
        <h3 className="text-base leading-6 font-medium text-foreground">Rules</h3>
        <div className="flex flex-col gap-6">
          <RuleRow
            label="Two approvers for large chargebacks"
            hint="Rebuttals over ₹10,000 go out only after two people approve them."
            checked={twoApprovers}
            onChange={(value) => {
              setTwoApprovers(value)
              recordAudit(value ? "You required two approvers over ₹10,000" : "You allowed one approver for any amount")
            }}
          />
          <RuleRow
            label="Only admins change the agent"
            hint="Approvers and viewers can’t change settings, connections or pause the agent."
            checked={adminsOnly}
            onChange={(value) => {
              setAdminsOnly(value)
              recordAudit(value ? "You limited agent changes to admins" : "You let approvers change agent settings")
            }}
          />
        </div>
      </section>
    </div>
  )
}
