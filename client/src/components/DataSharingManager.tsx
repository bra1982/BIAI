import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Share2, Trash2, Edit2 } from "lucide-react";

const toast = (config: any) => {
  console.log(config);
};

export function DataSharingManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"view" | "edit" | "admin">("view");

  // Queries
  const { data: sharedWithMe, isLoading: isLoadingSharedWithMe, refetch: refetchSharedWithMe } =
    trpc.sharing.listSharedWith.useQuery();

  const { data: sharedByMe, isLoading: isLoadingSharedByMe, refetch: refetchSharedByMe } =
    trpc.sharing.listSharedByOthers.useQuery();

  // Mutations
  const shareWithMutation = trpc.sharing.shareWith.useMutation({
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Dados compartilhados com sucesso",
      });
      setEmail("");
      setPermission("view");
      setIsOpen(false);
      refetchSharedByMe();
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao compartilhar dados",
        variant: "destructive",
      });
    },
  });

  const revokeMutation = trpc.sharing.revoke.useMutation({
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Acesso revogado com sucesso",
      });
      refetchSharedByMe();
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao revogar acesso",
        variant: "destructive",
      });
    },
  });

  const updatePermissionMutation = trpc.sharing.updatePermission.useMutation({
    onSuccess: () => {
      toast({
        title: "Sucesso",
        description: "Permissão atualizada com sucesso",
      });
      refetchSharedByMe();
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar permissão",
        variant: "destructive",
      });
    },
  });

  const handleShare = () => {
    if (!email) {
      toast({
        title: "Erro",
        description: "Por favor, insira um email",
        variant: "destructive",
      });
      return;
    }

    shareWithMutation.mutate({
      email,
      permission,
    });
  };

  const getPermissionLabel = (perm: string) => {
    switch (perm) {
      case "view":
        return "Visualização";
      case "edit":
        return "Edição";
      case "admin":
        return "Administrador";
      default:
        return perm;
    }
  };

  const getPermissionColor = (perm: string) => {
    switch (perm) {
      case "view":
        return "bg-blue-100 text-blue-800";
      case "edit":
        return "bg-yellow-100 text-yellow-800";
      case "admin":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Seção: Compartilhado Comigo */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Dados Compartilhados Comigo</h3>
        </div>

        {isLoadingSharedWithMe ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin" />
          </div>
        ) : sharedWithMe && sharedWithMe.length > 0 ? (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead>Compartilhado por</TableHead>
                  <TableHead>Permissão</TableHead>
                  <TableHead>Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sharedWithMe.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.sharedByEmail}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-sm font-medium ${getPermissionColor(item.permission)}`}>
                        {getPermissionLabel(item.permission)}
                      </span>
                    </TableCell>
                    <TableCell>{new Date(item.createdAt).toLocaleDateString("pt-BR")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Nenhum dado compartilhado com você no momento
          </div>
        )}
      </div>

      {/* Seção: Compartilhado por Mim */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Dados que Compartilhei</h3>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button>
                <Share2 className="w-4 h-4 mr-2" />
                Compartilhar Dados
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Compartilhar Dados</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Permissão</label>
                  <Select value={permission} onValueChange={(value: any) => setPermission(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="view">Visualização</SelectItem>
                      <SelectItem value="edit">Edição</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setIsOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleShare} disabled={shareWithMutation.isPending}>
                    {shareWithMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Compartilhar
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoadingSharedByMe ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin" />
          </div>
        ) : sharedByMe && sharedByMe.length > 0 ? (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted">
                  <TableHead>Email</TableHead>
                  <TableHead>Permissão</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="w-24">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sharedByMe.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.ownerEmail}</TableCell>
                    <TableCell>
                      <Select
                        value={item.permission}
                        onValueChange={(value: any) =>
                          updatePermissionMutation.mutate({
                            id: item.id,
                            permission: value,
                          })
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="view">Visualização</SelectItem>
                          <SelectItem value="edit">Edição</SelectItem>
                          <SelectItem value="admin">Administrador</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>{new Date(item.createdAt).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => revokeMutation.mutate({ id: item.id })}
                        disabled={revokeMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            Você ainda não compartilhou dados com ninguém
          </div>
        )}
      </div>
    </div>
  );
}
