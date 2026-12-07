import { useQuery } from "@tanstack/react-query";
import { getCompany } from "../api/company.api";

export const useCompany = () =>
  useQuery({
    queryKey: ["company"],
    queryFn: getCompany,
    staleTime: 5 * 60 * 1000,
  });
