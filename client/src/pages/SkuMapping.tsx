import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Loader2, Plus, Trash2, AlertCircle, Edit2 } from "lucide-react";
import { toast } from "sonner";

interface AlternativeSku {
  rawSku: string;
  multiplier: number;
  marketplace?: string;
}

interface NewMappingForm {
  canonicalSku: string;
  productName: string;
  alternatives: AlternativeSku[];
}

export default function SkuMapping() {
  const [newMapping, setNewMapping] = useState<NewMappingForm>({
    canonicalSku: "",
    productName: "",
    alternatives: [{ rawSku: "", multiplier: 1, marketplace: "" }],
  });
  const [editingMappingId, setEditingMappingId] = useState<number | null>(null);

  const { data: mappings, isLoading, refetch } = trpc.nfe.getSkuMappings.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.nfe.createSkuMapping.useMutation({
    onSuccess: () => {
      utils.nfe.getItemsByDateRange.invalidate();
      utils.nfe.getDashboardStats.invalidate();
      utils.nfe.getProductsByVolumeMapped.invalidate();
      refetch();
    },
  });

  const updateMutation = trpc.nfe.updateSkuMapping.useMutation({
    onSuccess: () => {
      utils.nfe.getItemsByDateRange.invalidate();
      utils.nfe.getDashboardStats.invalidate();
      utils.nfe.getProductsByVolumeMapped.invalidate();
      refetch();
    },
  });

  const deleteMutation = trpc.nfe.deleteSkuMapping.useMutation({
    onSuccess: () => {
      utils.nfe.getItemsByDateRange.invalidate();
      utils.nfe.getDashboardStats.invalidate();
      utils.nfe.getProductsByVolumeMapped.invalidate();
      refetch();
    },
  });

  // Agrupar mapeamentos por SKU canônico
  const groupedMappings = useMemo(() => {
    if (!mappings) return {};
    return mappings.reduce((acc: any, mapping) => {
      if (!acc[mapping.canonicalSku]) {
        acc[mapping.canonicalSku] = {
          canonicalSku: mapping.canonicalSku,
          productName: mapping.productName,
          alternatives: [],
        };
      }
      acc[mapping.canonicalSku].alternatives.push({
        id: mapping.id,
        rawSku: mapping.rawSku,
        multiplier: parseFloat(mapping.multiplier as any),
        marketplace: mapping.marketplace,
      });
      return acc;
    }, {});
  }, [mappings]);

  const handleAddAlternativeField = () => {
    setNewMapping({
      ...newMapping,
      alternatives: [
        ...newMapping.alternatives,
        { rawSku: "", multiplier: 1, marketplace: "" },
      ],
    });
  };

  const handleRemoveAlternativeField = (index: number) => {
    if (newMapping.alternatives.length > 1) {
      setNewMapping({
        ...newMapping,
        alternatives: newMapping.alternatives.filter((_, i) => i !== index),
      });
    }
  };

  const handleAlternativeChange = (
    index: number,
    field: keyof AlternativeSku,
    value: any
  ) => {
    const updated = [...newMapping.alternatives];
    if (field === "multiplier") {
      updated[index][field] = parseFloat(value) || 1;
    } else {
      updated[index][field] = value;
    }
    setNewMapping({ ...newMapping, alternatives: updated });
  };

  const handleEditMapping = (mapping: any) => {
    setEditingMappingId(mapping.id);
    setNewMapping({
      canonicalSku: mapping.canonicalSku,
      productName: mapping.productName || "",
      alternatives: [{ rawSku: mapping.rawSku, multiplier: mapping.multiplier, marketplace: mapping.marketplace || "" }],
    });
  };

  const handleCancelEdit = () => {
    setEditingMappingId(null);
    setNewMapping({
      canonicalSku: "",
      productName: "",
      alternatives: [{ rawSku: "", multiplier: 1, marketplace: "" }],
    });
  };

  const handleSaveMapping = async () => {
    if (!newMapping.canonicalSku.trim()) {
      toast.error("SKU Real é obrigatório");
      return;
    }

    if (newMapping.alternatives.some((alt) => !alt.rawSku.trim())) {
      toast.error("Todos os SKUs alternativos são obrigatórios");
      return;
    }

    try {
      if (editingMappingId) {
        // Editar mapeamento existente
        await updateMutation.mutateAsync({
          id: editingMappingId,
          canonicalSku: newMapping.canonicalSku,
          rawSku: newMapping.alternatives[0].rawSku,
          multiplier: newMapping.alternatives[0].multiplier,
          productName: newMapping.productName || undefined,
          marketplace: newMapping.alternatives[0].marketplace || undefined,
        });
        toast.success("Mapeamento atualizado com sucesso!");
      } else {
        // Criar novo(s) mapeamento(s)
        for (const alt of newMapping.alternatives) {
          await createMutation.mutateAsync({
            canonicalSku: newMapping.canonicalSku,
            rawSku: alt.rawSku,
            multiplier: alt.multiplier,
            productName: newMapping.productName || undefined,
            marketplace: alt.marketplace || undefined,
          });
        }
        toast.success(`Mapeamento(s) para SKU ${newMapping.canonicalSku} criado(s) com sucesso!`);
      }

      setNewMapping({
        canonicalSku: "",
        productName: "",
        alternatives: [{ rawSku: "", multiplier: 1, marketplace: "" }],
      });
      setEditingMappingId(null);
      refetch();
    } catch (error) {
      toast.error("Erro ao salvar mapeamento");
    }
  };

  const handleDeleteMapping = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success("Mapeamento removido");
      refetch();
    } catch (error) {
      toast.error("Erro ao remover mapeamento");
    }
  };

  const handleAddToExistingGroup = (canonicalSku: string, group: any) => {
    setNewMapping({
      canonicalSku,
      productName: group.productName || "",
      alternatives: [{ rawSku: "", multiplier: 1, marketplace: "" }],
    });
    setEditingMappingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mapeamento de SKUs</h1>
        <p className="text-muted-foreground mt-2">
          Cadastre SKUs alternativos e seus multiplicadores de quantidade
        </p>
      </div>

      {/* Novo/Editar Mapeamento */}
      <Card>
        <CardHeader>
          <CardTitle>
            {editingMappingId ? "Editar Mapeamento" : "Novo Mapeamento de SKU"}
          </CardTitle>
          <CardDescription>
            {editingMappingId
              ? "Edite os dados do mapeamento"
              : "Adicione um SKU real e seus SKUs alternativos de marketplaces"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* SKU Real */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="canonicalSku">SKU Real *</Label>
              <Input
                id="canonicalSku"
                placeholder="Ex: 4243"
                value={newMapping.canonicalSku}
                onChange={(e) =>
                  setNewMapping({ ...newMapping, canonicalSku: e.target.value })
                }
                disabled={editingMappingId !== null}
              />
            </div>
            <div>
              <Label htmlFor="productName">Nome do Produto (opcional)</Label>
              <Input
                id="productName"
                placeholder="Ex: Produto Teste Tem Vida Cápsulas"
                value={newMapping.productName}
                onChange={(e) =>
                  setNewMapping({ ...newMapping, productName: e.target.value })
                }
              />
            </div>
          </div>

          {/* SKUs Alternativos */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">SKUs Alternativos NK</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddAlternativeField}
              >
                <Plus className="w-4 h-4 mr-1" />
                Adicionar SKU
              </Button>
            </div>

            <div className="space-y-3">
              {newMapping.alternatives.map((alt, idx) => (
                <div key={idx} className="flex gap-2 items-end p-3 bg-muted rounded-lg">
                  <div className="flex-1">
                    <Label className="text-xs">SKU Alternativo NK (Marketplace)</Label>
                    <Input
                      placeholder="Ex: IP-CSBR-746E"
                      value={alt.rawSku}
                      onChange={(e) =>
                        handleAlternativeChange(idx, "rawSku", e.target.value)
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="w-24">
                    <Label className="text-xs">Multiplicador</Label>
                    <Input
                      type="number"
                      placeholder="1"
                      min="0.1"
                      step="0.1"
                      value={alt.multiplier}
                      onChange={(e) =>
                        handleAlternativeChange(idx, "multiplier", e.target.value)
                      }
                      className="mt-1"
                    />
                  </div>
                  <div className="w-40">
                    <Label className="text-xs">Marketplace (opcional)</Label>
                    <Input
                      placeholder="Ex: Amazon"
                      value={alt.marketplace || ""}
                      onChange={(e) =>
                        handleAlternativeChange(idx, "marketplace", e.target.value)
                      }
                      className="mt-1"
                    />
                  </div>
                  {newMapping.alternatives.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveAlternativeField(idx)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={handleSaveMapping}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="flex-1"
            >
              {createMutation.isPending || updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando...
                </>
              ) : editingMappingId ? (
                "Atualizar Mapeamento"
              ) : (
                "Salvar Mapeamento"
              )}
            </Button>
            {editingMappingId && (
              <Button
                onClick={handleCancelEdit}
                variant="outline"
                className="flex-1"
              >
                Cancelar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mapeamentos Existentes */}
      <Card>
        <CardHeader>
          <CardTitle>Mapeamentos Cadastrados</CardTitle>
          <CardDescription>
            {isLoading ? "Carregando..." : `${mappings?.length || 0} mapeamentos`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : Object.keys(groupedMappings).length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              Nenhum mapeamento cadastrado
            </div>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedMappings).map(([canonicalSku, group]: any) => (
                <div key={canonicalSku} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-mono font-bold text-lg">{canonicalSku}</h3>
                      {group.productName && (
                        <p className="text-sm text-muted-foreground">
                          {group.productName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {group.alternatives.length} SKU(s)
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddToExistingGroup(canonicalSku, group)}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Adicionar
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {group.alternatives.map((alt: any) => (
                      <div
                        key={alt.id}
                        className="flex items-center justify-between p-3 bg-muted rounded text-sm"
                      >
                        <div className="flex-1">
                          <div className="font-mono font-medium">{alt.rawSku}</div>
                          {alt.marketplace && (
                            <div className="text-xs text-muted-foreground">
                              {alt.marketplace}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="font-medium">×{alt.multiplier}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditMapping(alt)}
                            disabled={updateMutation.isPending}
                          >
                            <Edit2 className="w-4 h-4 text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteMapping(alt.id)}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <p className="font-medium mb-2">Como funciona:</p>
              <ul className="space-y-1 text-xs">
                <li>
                  • <strong>SKU Real:</strong> O código canônico do seu produto (ex: 4243)
                </li>
                <li>
                  • <strong>SKU Alternativo NK:</strong> SKU do marketplace (ex: IP-CSBR-746E, 4243-1, 7898205134568)
                </li>
                <li>
                  • <strong>Multiplicador:</strong> Quantas unidades do SKU real correspondem a este SKU alternativo
                </li>
                <li>
                  • Exemplo: SKU 4243 pode ter 5 SKUs alternativos com diferentes multiplicadores
                </li>
                <li>
                  • Use "Adicionar SKU" para adicionar múltiplos SKUs alternativos ao mesmo SKU Real
                </li>
                <li>
                  • Use o ícone de edição para editar um mapeamento existente
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
