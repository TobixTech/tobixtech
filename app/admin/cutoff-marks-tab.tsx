import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Pencil, Trash2, Plus, Loader2, Check, X } from "lucide-react"

interface CutoffMark {
  id: string
  department_id: string | null
  department_name: string
  jamb_cutoff: number
  post_utme: number | null
  notes: string | null
  academic_year: string
  updated_at: string
}

export function CutoffMarksTab() {
  const [marks, setMarks] = useState<CutoffMark[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<CutoffMark | null>(null)
  const [editForm, setEditForm] = useState({
    department_name: "",
    jamb_cutoff: 150,
    post_utme: null as number | null,
    notes: "",
  })
  const [flash, setFlash] = useState("")

  const supabase = createClient()

  useEffect(() => {
    loadMarks()
  }, [])

  async function loadMarks() {
    setLoading(true)
    const { data } = await supabase
      .from("cutoff_marks")
      .select("*")
      .eq("academic_year", "2026/2027")
      .order("department_name")

    setMarks((data as CutoffMark[]) || [])
    setLoading(false)
  }

  function showFlash(msg: string) {
    setFlash(msg)
    setTimeout(() => setFlash(""), 3000)
  }

  async function saveEdit() {
    if (!editing || !editForm.department_name || !editForm.jamb_cutoff) {
      showFlash("Department and cutoff required")
      return
    }

    const { error } = await supabase
      .from("cutoff_marks")
      .update({
        department_name: editForm.department_name,
        jamb_cutoff: editForm.jamb_cutoff,
        post_utme: editForm.post_utme,
        notes: editForm.notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", editing.id)

    if (error) {
      showFlash(`Error: ${error.message}`)
      return
    }

    setEditing(null)
    await loadMarks()
    showFlash("Cutoff mark updated")
  }

  async function deleteMark(id: string) {
    if (!confirm("Delete this cutoff mark?")) return

    const { error } = await supabase
      .from("cutoff_marks")
      .delete()
      .eq("id", id)

    if (error) {
      showFlash(`Error: ${error.message}`)
      return
    }

    await loadMarks()
    showFlash("Cutoff mark deleted")
  }

  if (loading) {
    return <div className="text-slate-400">Loading cutoff marks...</div>
  }

  return (
    <div className="space-y-4">
      {flash && (
        <div className="p-3 bg-emerald-900/30 border border-emerald-600 rounded text-emerald-200 text-sm">
          {flash}
        </div>
      )}

      {editing && (
        <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
          <h3 className="font-semibold mb-3 text-white">Edit Cutoff Mark</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Department Name</label>
              <input
                type="text"
                value={editForm.department_name}
                onChange={(e) =>
                  setEditForm({ ...editForm, department_name: e.target.value })
                }
                className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">JAMB Cutoff</label>
              <input
                type="number"
                value={editForm.jamb_cutoff}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    jamb_cutoff: parseInt(e.target.value),
                  })
                }
                className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Post-UTME (optional)</label>
              <input
                type="number"
                value={editForm.post_utme || ""}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    post_utme: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Notes</label>
              <input
                type="text"
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={saveEdit}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-sm font-medium"
            >
              Save
            </button>
            <button
              onClick={() => setEditing(null)}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <h3 className="font-semibold text-white mb-3">
          FUOYE 2026/2027 Cutoff Marks ({marks.length} departments)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left px-3 py-2 text-slate-400">Department</th>
                <th className="text-center px-3 py-2 text-slate-400">JAMB</th>
                <th className="text-center px-3 py-2 text-slate-400">Post-UTME</th>
                <th className="text-left px-3 py-2 text-slate-400">Notes</th>
                <th className="text-center px-3 py-2 text-slate-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {marks.map((mark) => (
                <tr key={mark.id} className="border-b border-slate-800 hover:bg-slate-900/50">
                  <td className="px-3 py-2 text-white">{mark.department_name}</td>
                  <td className="text-center px-3 py-2 text-cyan-400 font-semibold">
                    {mark.jamb_cutoff}
                  </td>
                  <td className="text-center px-3 py-2 text-slate-400">
                    {mark.post_utme || "-"}
                  </td>
                  <td className="px-3 py-2 text-slate-500 text-xs">{mark.notes || "-"}</td>
                  <td className="px-3 py-2 text-center">
                    <button
                      onClick={() => {
                        setEditing(mark)
                        setEditForm({
                          department_name: mark.department_name,
                          jamb_cutoff: mark.jamb_cutoff,
                          post_utme: mark.post_utme,
                          notes: mark.notes || "",
                        })
                      }}
                      className="inline-block p-1 hover:bg-slate-700 rounded"
                    >
                      <Pencil size={14} className="text-blue-400" />
                    </button>
                    <button
                      onClick={() => deleteMark(mark.id)}
                      className="inline-block p-1 hover:bg-slate-700 rounded ml-1"
                    >
                      <Trash2 size={14} className="text-rose-400" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="text-xs text-slate-500 mt-4 p-3 bg-slate-900 rounded">
        <p>
          These cutoff marks are displayed in real-time across the site. Update here to reflect
          changes immediately.
        </p>
      </div>
    </div>
  )
}
