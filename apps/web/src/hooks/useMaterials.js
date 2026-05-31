import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMaterialsAPI, uploadMaterialAPI, deleteMaterialAPI } from "@/api/materials";
import { toast } from "@/stores/toast-store";

export const useMaterialsQuery = (batchId) => {
  return useQuery({
    queryKey: ["materials", "batch", batchId],
    queryFn: () => getMaterialsAPI(batchId),
    select: (data) => data.materials ?? [],
    enabled: !!batchId,
  });
};

export const useUploadMaterialMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMaterialAPI,
    onSuccess: (_data, variables) => {
      toast.success("Material uploaded successfully");
      queryClient.invalidateQueries({ queryKey: ["materials", "batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to upload material";
      toast.error(message);
    },
  });
};

export const useDeleteMaterialMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMaterialAPI,
    onSuccess: (_data, variables) => {
      toast.success("Material deleted");
      queryClient.invalidateQueries({ queryKey: ["materials", "batch", variables.batchId] });
    },
    onError: (error) => {
      const message = error.response?.data?.error?.message || "Failed to delete material";
      toast.error(message);
    },
  });
};
