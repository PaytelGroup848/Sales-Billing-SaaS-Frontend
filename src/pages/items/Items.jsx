import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  History,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { Layout } from "../../components/layout/Layout";
import { Button } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { ConfirmDialog } from "../../components/shared/ConfirmDialog";
import { ItemFormModal } from "../../features/items/ItemFormModal";
import { ViewItemModal } from "../../features/items/ViewItemModal";
import { ItemHistoryModal } from "../../features/items/ItemHistoryModal";
import { ItemFieldsModal } from "../../features/items/ItemFieldsModal";
import { BulkUploadModal } from "../../features/bulk-upload/BulkUploadModal";
import {
  getItems,
  deleteItem,
  bulkUploadItems,
  downloadItemsTemplate,
} from "../../api/items.api";
import { useAuth } from "../../context/AuthContext.jsx";
import { usePagination } from "../../hooks/usePagination";
import { useDebounce } from "../../hooks/useDebounce";
import { formatCurrency } from "../../utils/formatters";
import toast from "react-hot-toast";

export const Items = () => {
  const { user } = useAuth();
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isFieldsModalOpen, setIsFieldsModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [viewingItem, setViewingItem] = useState(null);
  const [historyItem, setHistoryItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const { page, setPage } = usePagination();
  const queryClient = useQueryClient();

  const canCreate = user?.role === "superadmin" || user?.role === "sales";
  const canDelete = user?.role === "superadmin";

  const { data, isLoading } = useQuery({
    queryKey: ["items", { page, search: debouncedSearch }],
    queryFn: () => getItems({ page, search: debouncedSearch }),
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, setPage]);

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteItem(id),
    onSuccess: () => {
      toast.success("Item deleted successfully!");
      queryClient.invalidateQueries(["items"]);
      setIsDeleteConfirmOpen(false);
      setDeletingItem(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete item");
    },
  });

  const columns = [
    { key: "index", label: "#", render: (_, i) => (page - 1) * 10 + i + 1 },
    { key: "itemName", label: "Item Name" },
    { key: "hsnCode", label: "HSN Code", render: (row) => row.hsnCode || "—" },
    { key: "quantity", label: "Quantity" },
    { key: "rate", label: "Rate", render: (row) => formatCurrency(row.rate) },
    {
      key: "value",
      label: "Value",
      render: (row) => formatCurrency(row.value),
    },
    { key: "units", label: "Units", render: (row) => row.units || "—" },
    { key: "godown", label: "Godown", render: (row) => row.godown || "—" },
    {
      key: "taxRate",
      label: "Tax Rate",
      render: (row) => `${row.taxType || "GST"} ${row.taxRate ?? 0}%`,
    },

    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            title="View details"
            className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
            onClick={() => {
              setViewingItem(row);
              setIsViewModalOpen(true);
            }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Edit item"
            onClick={() => {
              setEditingItem(row);
              setIsFormModalOpen(true);
            }}
          >
            <Edit className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="View history"
            className="text-amber-600 hover:text-amber-800 hover:bg-amber-50"
            onClick={() => {
              setHistoryItem(row);
              setIsHistoryModalOpen(true);
            }}
          >
            <History className="w-4 h-4 text-green-700" />
          </Button>
          {canDelete && (
            <Button
              variant="ghost"
              size="sm"
              title="Delete item"
              onClick={() => {
                setDeletingItem(row);
                setIsDeleteConfirmOpen(true);
              }}
            >
              <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Layout pageTitle="Items & Inventory">
      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="w-full sm:w-72">
            <SearchInput placeholder="Search items..." onChange={setSearch} />
          </div>
          {canCreate && (
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => setIsBulkUploadOpen(true)}
              >
                <Upload className="w-4 h-4" />
                Bulk Upload
              </Button>
              <Button
                variant="secondary"
                onClick={() => setIsFieldsModalOpen(true)}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Manage Fields
              </Button>
              <Button
                onClick={() => {
                  setEditingItem(null);
                  setIsFormModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Add Item
              </Button>
            </div>
          )}
        </div>

        <div className="p-6">
          <Table columns={columns} data={data?.items} isLoading={isLoading} />
          {data?.totalPages > 1 && (
            <Pagination
              currentPage={data.page}
              totalPages={data.totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>

      <ItemFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingItem(null);
        }}
        item={editingItem}
      />

      <ViewItemModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewingItem(null);
        }}
        item={viewingItem}
      />

      <ItemHistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => {
          setIsHistoryModalOpen(false);
          setHistoryItem(null);
        }}
        item={historyItem}
      />

      <ItemFieldsModal
        isOpen={isFieldsModalOpen}
        onClose={() => setIsFieldsModalOpen(false)}
      />

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Items"
        description="Upload an Excel (.xlsx, .xls) or CSV (.csv) file to add items in bulk (maximum 100 records per upload)"
        templateFileName="Items_Bulk_Upload_Template.xlsx"
        onDownloadTemplate={downloadItemsTemplate}
        uploadFn={bulkUploadItems}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["items"] });
        }}
      />

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onClose={() => {
          setIsDeleteConfirmOpen(false);
          setDeletingItem(null);
        }}
        onConfirm={() => deleteMutation.mutate(deletingItem._id)}
        title="Delete Item"
        message={`Are you sure you want to delete item "${deletingItem?.itemName}"?`}
        confirmText="Delete"
        isLoading={deleteMutation.isPending}
      />
    </Layout>
  );
};
