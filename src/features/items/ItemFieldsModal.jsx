import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, PencilLine, Check, X } from "lucide-react";
import { Modal } from "../../components/ui/Modal";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { Spinner } from "../../components/ui/Spinner";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import {
  getItemFields,
  createItemField,
  updateItemField,
  deleteItemField,
} from "../../api/items.api";
import { useAuth } from "../../context/AuthContext.jsx";
import toast from "react-hot-toast";

/* Item module ke global custom fields manage karo (e.g. IMEI, Serial No.).
   Yahan add ki gayi field har naye item ke form me apne aap aa jaati hai. */
export const ItemFieldsModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const canDelete = user?.role === "superadmin";

  const [newLabel, setNewLabel] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [deletingField, setDeletingField] = useState(null);

  const { data: fields = [], isLoading } = useQuery({
    queryKey: ["item-fields"],
    queryFn: getItemFields,
    enabled: isOpen,
  });

  const invalidate = () => queryClient.invalidateQueries(["item-fields"]);

  const createMutation = useMutation({
    mutationFn: createItemField,
    onSuccess: () => {
      toast.success("Field added successfully!");
      setNewLabel("");
      invalidate();
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || "Failed to add field"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, label }) => updateItemField(id, { label }),
    onSuccess: () => {
      toast.success("Field updated successfully!");
      setEditingId(null);
      setEditingLabel("");
      invalidate();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update field");
      setEditingId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteItemField(id),
    onSuccess: () => {
      toast.success("Field deleted successfully!");
      setDeletingField(null);
      invalidate();
      /* Us field ki values items se hat gayi — list refresh */
      queryClient.invalidateQueries(["items"]);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete field");
      setDeletingField(null);
    },
  });

  const handleAdd = () => {
    const label = newLabel.trim();
    if (!label) return toast.error("Field name is required");
    createMutation.mutate({ label });
  };

  const handleSaveEdit = () => {
    const label = editingLabel.trim();
    if (!label) return toast.error("Field name is required");
    updateMutation.mutate({ id: editingId, label });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manage Item Fields">
      <div className="space-y-5">
        <p className="text-sm text-gray-500">
          Add extra fields like IMEI or Serial No. They will appear on every
          item form across the app.
        </p>

        {/* Add new field */}
        <div className="flex items-end gap-3">
          <Input
            label="New Field Name"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="e.g. IMEI"
            className="flex-1"
          />
          <Button
            type="button"
            onClick={handleAdd}
            disabled={createMutation.isPending}
          >
            <Plus className="w-4 h-4" />
            {createMutation.isPending ? "Adding..." : "Add Field"}
          </Button>
        </div>

        {/* Existing fields */}
        <div className="rounded-xl border border-gray-200">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : fields.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">
              No custom fields yet. Add one above.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {fields.map((field) => {
                const isEditing = editingId === field._id;
                return (
                  <li
                    key={field._id}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    {isEditing ? (
                      <>
                        <input
                          value={editingLabel}
                          onChange={(e) => setEditingLabel(e.target.value)}
                          autoFocus
                          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                        />
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleSaveEdit}
                          disabled={updateMutation.isPending}
                          title="Save"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => setEditingId(null)}
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
                          {field.label}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          title="Rename field"
                          onClick={() => {
                            setEditingId(field._id);
                            setEditingLabel(field.label);
                          }}
                        >
                          <PencilLine className="w-4 h-4" />
                        </Button>
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            title="Delete field"
                            onClick={() => setDeletingField(field)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deletingField)}
        onClose={() => setDeletingField(null)}
        onConfirm={() => deleteMutation.mutate(deletingField._id)}
        title="Delete Field"
        message={`Delete field "${deletingField?.label}"? Its values will be removed from all items.`}
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </Modal>
  );
};
