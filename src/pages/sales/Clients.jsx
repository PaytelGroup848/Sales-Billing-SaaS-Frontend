import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Eye, Upload } from "lucide-react";
import { Layout } from "../../components/layout/Layout";
import { Button } from "../../components/ui/Button";
import { Table } from "../../components/ui/Table";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { Select } from "../../components/ui/Select";
import { CreateClientModal } from "../../features/clients/CreateClientModal";
import { EditClientModal } from "../../features/clients/EditClientModal";
import { ViewClientModal } from "../../features/clients/ViewClientModal";
import { PartySummaryCards } from "../../features/clients/PartySummaryCards";
import { BulkUploadModal } from "../../features/bulk-upload/BulkUploadModal";
import {
  getClients,
  bulkUploadClients,
  downloadClientsTemplate,
} from "../../api/clients.api";
import { usePagination } from "../../hooks/usePagination";
import { useDebounce } from "../../hooks/useDebounce";
import { Badge } from "../../components/ui/Badge";

export const Clients = () => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [viewingClient, setViewingClient] = useState(null);
  const [search, setSearch] = useState("");
  const [balanceType, setBalanceType] = useState("");
  const [partyType, setPartyType] = useState("");
  const debouncedSearch = useDebounce(search);
  const { page, setPage } = usePagination();
  const queryClient = useQueryClient();

  useEffect(() => {
    setPage(1);
  }, [balanceType, partyType, setPage]);

  const { data, isLoading } = useQuery({
    queryKey: [
      "clients",
      { page, search: debouncedSearch, balanceType, partyType },
    ],
    queryFn: () =>
      getClients({ page, search: debouncedSearch, balanceType, partyType }),
    placeholderData: (previousData) => previousData,
  });

  const columns = [
    { key: "index", label: "S.No", render: (_, i) => (page - 1) * 10 + i + 1 },
    { key: "representativeName", label: "Representative" },
    { key: `${"companyName" || "NA"}`, label: "Company" },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "gstNumber", label: "GST" },
    { key: "salesRepName", label: "Sales Rep" },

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
              setViewingClient(row);
              setIsViewModalOpen(true);
            }}
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingClient(row);
              setIsEditModalOpen(true);
            }}
          >
            <Edit className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Layout pageTitle="Party">
      <PartySummaryCards
        summary={data?.summary}
        active={balanceType}
        onChange={setBalanceType}
        isLoading={isLoading && !data}
      />

      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="w-full sm:w-64">
              <SearchInput
                placeholder="Search clients..."
                onChange={setSearch}
              />
            </div>
            <Select
              options={[
                { value: "", label: "All Parties" },
                { value: "Customer", label: "Customer" },
                { value: "Supplier", label: "Supplier" },
              ]}
              value={partyType}
              onChange={(e) => setPartyType(e.target.value)}
              className="w-full sm:w-48"
            />
          </div>
          <Button variant="secondary" onClick={() => setIsBulkUploadOpen(true)}>
            <Upload className="w-4 h-4" />
            Bulk Upload
          </Button>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Create Party
          </Button>
        </div>

        <div className="p-6">
          <Table columns={columns} data={data?.clients} isLoading={isLoading} />
          {data?.totalPages > 1 && (
            <Pagination
              currentPage={data.page}
              totalPages={data.totalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>

      <CreateClientModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      <EditClientModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingClient(null);
        }}
        client={editingClient}
      />
      <ViewClientModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewingClient(null);
        }}
        client={viewingClient}
      />

      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        title="Bulk Upload Parties"
        description="Upload an Excel (.xlsx, .xls) or CSV (.csv) file to add parties in bulk (maximum 100 records per upload)."
        templateFileName="Parties_Bulk_Upload_Template.xlsx"
        onDownloadTemplate={downloadClientsTemplate}
        uploadFn={bulkUploadClients}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["clients"] });
        }}
      />
    </Layout>
  );
};
