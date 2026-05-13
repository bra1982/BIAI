import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { 
  Trash2, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Eye, 
  EyeOff,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subDays, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PeriodFilterButtons } from "@/components/PeriodFilterButtons";

interface XmlManagementProps {
  onXmlDeleted?: () => void;
}

const ITEMS_PER_PAGE = 20;

export function XmlManagement({ onXmlDeleted }: XmlManagementProps) {
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [startDate, setStartDate] = useState<Date>(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date>(() => endOfMonth(new Date()));
  const [selectedCnpjs, setSelectedCnpjs] = useState<string[]>([]);
  const [selectedMarketplaces, setSelectedMarketplaces] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  // Queries
  const { data: xmlsData, isLoading: isLoadingXmls, refetch: refetchXmls } = trpc.nfe.listXmlsWithFilters.useQuery({
    startDate,
    endDate,
    cnpjs: selectedCnpjs.length > 0 ? selectedCnpjs : undefined,
    marketplace: selectedMarketplaces.length > 0 ? selectedMarketplaces : undefined,
    isDuplicate: showDuplicates ? true : undefined,
    limit: ITEMS_PER_PAGE,
    offset: (currentPage - 1) * ITEMS_PER_PAGE,
  } as any);

  const { data: duplicates, isLoading: isLoadingDuplicates } = trpc.nfe.listDuplicates.useQuery();

  // Obter CNPJs e Marketplaces únicos do período
  const { data: uniqueCnpjs = [] } = trpc.nfe.getUniqueCnpjsByPeriod.useQuery({
    startDate,
    endDate,
  });

  const { data: uniqueMarketplaces = [] } = trpc.nfe.getUniqueMarketplacesByPeriod.useQuery({
    startDate,
    endDate,
  });

  // Mutations
  const deleteXmlMutation = trpc.nfe.deleteXml.useMutation();
  const deleteMultipleMutation = trpc.nfe.deleteMultipleXmls.useMutation();
  const deleteInvalidUfMutation = trpc.nfe.deleteXmlsWithInvalidUf.useMutation();

  const handleDeleteXml = async (id: number, fileName: string) => {
    if (!confirm(`Tem certeza que deseja deletar "${fileName}"?`)) return;

    try {
      await deleteXmlMutation.mutateAsync({ id });
      toast.success("XML deletado com sucesso");
      refetchXmls();
      onXmlDeleted?.();
    } catch (error) {
      toast.error("Erro ao deletar XML");
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      toast.error("Selecione pelo menos um XML");
      return;
    }

    if (!confirm(`Tem certeza que deseja deletar ${selectedIds.length} XML(s)?`)) return;

    try {
      const result = await deleteMultipleMutation.mutateAsync({ ids: selectedIds });
      toast.success(`${result.successCount} XML(s) deletado(s)`);
      if (result.errorCount > 0) {
        toast.error(`${result.errorCount} erro(s) ao deletar`);
      }
      setSelectedIds([]);
      refetchXmls();
      onXmlDeleted?.();
    } catch (error) {
      toast.error("Erro ao deletar XMLs");
    }
  };

  const handleDeleteInvalidUf = async () => {
    if (!confirm("Tem certeza que deseja deletar todos os XMLs com UF inválida (XX)?")) return;

    try {
      const result = await deleteInvalidUfMutation.mutateAsync();
      if (result.deletedCount > 0) {
        toast.success(`${result.deletedCount} XML(s) com UF inválida deletado(s)`);
        refetchXmls();
        onXmlDeleted?.();
      } else {
        toast.info("Nenhum XML com UF inválida encontrado");
      }
    } catch (error) {
      toast.error("Erro ao deletar XMLs com UF inválida");
    }
  };

  const toggleSelectAll = () => {
    if (!xmlsList || xmlsList.length === 0) return;
    if (selectedIds.length === xmlsList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(xmlsList.map((xml: any) => xml.id));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCnpj = (cnpj: string) => {
    setSelectedCnpjs((prev) =>
      prev.includes(cnpj) ? prev.filter((c) => c !== cnpj) : [...prev, cnpj]
    );
    setCurrentPage(1);
  };

  const toggleMarketplace = (marketplace: string) => {
    setSelectedMarketplaces((prev) =>
      prev.includes(marketplace) ? prev.filter((m) => m !== marketplace) : [...prev, marketplace]
    );
    setCurrentPage(1);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "processed":
        return (
          <div className="flex items-center gap-1 text-green-600">
            <CheckCircle className="h-4 w-4" />
            <span className="text-xs">Processado</span>
          </div>
        );
      case "pending":
        return (
          <div className="flex items-center gap-1 text-yellow-600">
            <Clock className="h-4 w-4" />
            <span className="text-xs">Pendente</span>
          </div>
        );
      case "error":
        return (
          <div className="flex items-center gap-1 text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span className="text-xs">Erro</span>
          </div>
        );
      case "duplicate":
        return (
          <div className="flex items-center gap-1 text-orange-600">
            <AlertCircle className="h-4 w-4" />
            <span className="text-xs">Duplicado</span>
          </div>
        );
      default:
        return <span className="text-xs">{status}</span>;
    }
  };

  const xmlsList = showDuplicates ? duplicates : xmlsData?.data;
  const totalXmls = showDuplicates ? duplicates?.length : xmlsData?.total;
  const totalPages = Math.ceil((totalXmls || 0) / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Pré-filtros de Período */}
      <PeriodFilterButtons
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
      />

      {/* Filtros Avançados */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros Avançados</CardTitle>
          <CardDescription>Refine sua busca por CNPJ e Marketplace</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Filtro por CNPJ */}
          <div>
            <Label className="mb-3 block font-medium">CNPJs de Faturamento</Label>
            <div className="space-y-2 max-h-40 overflow-y-auto border rounded-lg p-3">
              {uniqueCnpjs.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum CNPJ encontrado</p>
              ) : (
                uniqueCnpjs.map((cnpj: string) => (
                  <div key={cnpj} className="flex items-center gap-2">
                    <Checkbox
                      id={`cnpj-${cnpj}`}
                      checked={selectedCnpjs.includes(cnpj)}
                      onCheckedChange={() => toggleCnpj(cnpj)}
                    />
                    <Label htmlFor={`cnpj-${cnpj}`} className="text-sm cursor-pointer">
                      {cnpj}
                    </Label>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Filtro por Marketplace */}
          <div>
            <Label className="mb-3 block font-medium">Marketplaces</Label>
            <div className="space-y-2 max-h-40 overflow-y-auto border rounded-lg p-3">
              {uniqueMarketplaces.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum marketplace encontrado</p>
              ) : (
                uniqueMarketplaces.map((marketplace: string) => (
                  <div key={marketplace} className="flex items-center gap-2">
                    <Checkbox
                      id={`marketplace-${marketplace}`}
                      checked={selectedMarketplaces.includes(marketplace)}
                      onCheckedChange={() => toggleMarketplace(marketplace)}
                    />
                    <Label htmlFor={`marketplace-${marketplace}`} className="text-sm cursor-pointer">
                      {marketplace}
                    </Label>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedCnpjs([]);
                setSelectedMarketplaces([]);
                setShowDuplicates(false);
                setCurrentPage(1);
              }}
              className="w-full md:w-auto"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Limpar Filtros
            </Button>
            <Button
              variant={showDuplicates ? "default" : "outline"}
              onClick={() => {
                setShowDuplicates(!showDuplicates);
                setCurrentPage(1);
              }}
              className="w-full md:w-auto"
            >
              {showDuplicates ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
              {showDuplicates ? "Mostrar Todos" : "Mostrar Duplicatas"}
            </Button>

          </div>
        </CardContent>
      </Card>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total de XMLs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalXmls || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {showDuplicates ? "Duplicatas encontradas" : "XMLs no período"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">CNPJs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueCnpjs.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Disponíveis no período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Marketplaces</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{uniqueMarketplaces.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Disponíveis no período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Selecionados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{selectedIds.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Prontos para ação
            </p>
          </CardContent>
        </Card>

        {selectedIds.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Ações</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteSelected}
                disabled={deleteMultipleMutation.isPending}
                className="w-full"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar {selectedIds.length}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabela de XMLs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {showDuplicates ? "XMLs Duplicados" : "Gerenciamento de XMLs"}
          </CardTitle>
          <CardDescription>
            {showDuplicates
              ? "XMLs marcados como duplicatas"
              : `Página ${currentPage} de ${totalPages || 1}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingXmls || isLoadingDuplicates ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">Carregando XMLs...</p>
            </div>
          ) : !xmlsList || xmlsList.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">
                {showDuplicates ? "Nenhuma duplicata encontrada" : "Nenhum XML encontrado"}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <input
                          type="checkbox"
                          checked={
                            xmlsList.length > 0 &&
                            selectedIds.length === xmlsList.length
                          }
                          onChange={toggleSelectAll}
                          className="rounded border-gray-300"
                        />
                      </TableHead>
                      <TableHead>Arquivo</TableHead>
                      <TableHead>Data Emissão</TableHead>
                      <TableHead>CNPJ</TableHead>
                      <TableHead>Marketplace</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {xmlsList.map((xml: any) => (
                      <TableRow key={xml.id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(xml.id)}
                            onChange={() => toggleSelect(xml.id)}
                            className="rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell className="font-medium text-sm">
                          {xml.fileName}
                        </TableCell>
                        <TableCell className="text-sm">
                          {xml.emissionDate
                            ? format(new Date(xml.emissionDate), "dd/MM/yyyy", { locale: ptBR })
                            : "-"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {xml.emitterCnpj}
                        </TableCell>
                        <TableCell className="text-sm">
                          {xml.marketplace || "-"}
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          R$ {(parseFloat(xml.totalValue as any) || 0).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(xml.status)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteXml(xml.id, xml.fileName)}
                            disabled={deleteXmlMutation.isPending}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginação */}
              {!showDuplicates && totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} a{" "}
                    {Math.min(currentPage * ITEMS_PER_PAGE, totalXmls || 0)} de {totalXmls || 0}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-8"
                        >
                          {page}
                        </Button>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
