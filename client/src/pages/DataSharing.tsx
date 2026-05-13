import DashboardLayout from "@/components/DashboardLayout";
import { DataSharingManager } from "@/components/DataSharingManager";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DataSharing() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compartilhamento de Dados</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie o acesso aos seus dados com outros usuários
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Gerenciador de Compartilhamento</CardTitle>
            <CardDescription>
              Compartilhe seus dados com outros usuários e controle as permissões de acesso
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataSharingManager />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sobre Permissões</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Visualização</h4>
              <p className="text-sm text-muted-foreground">
                Permite que o usuário visualize seus dados, mas não pode fazer alterações
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Edição</h4>
              <p className="text-sm text-muted-foreground">
                Permite que o usuário visualize e edite seus dados
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Administrador</h4>
              <p className="text-sm text-muted-foreground">
                Acesso total aos seus dados, incluindo compartilhamento com outros usuários
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
