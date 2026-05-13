import { useState, useRef, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Upload, CheckCircle, AlertCircle, Loader2, FileText } from "lucide-react";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { PeriodFilterButtons } from "@/components/PeriodFilterButtons";
import { XmlManagement } from "@/components/XmlManagement";

export default function UploadXmls() {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [startDate, setStartDate] = useState(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState(() => endOfMonth(new Date()));
  const [showManagement, setShowManagement] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadMutation = trpc.nfe.uploadXmls.useMutation();

  // Obter contagem de XMLs no período
  const { data: xmlCountData, isLoading: isLoadingCount, refetch: refetchCount } = trpc.nfe.getXmlCountByPeriod.useQuery({
    startDate,
    endDate,
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter((file) => file.name.endsWith(".xml"));
      setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error("Selecione pelo menos um arquivo XML");
      return;
    }

    setIsUploading(true);
    setUploadProgress({ current: 0, total: files.length });

    const BATCH_SIZE = 50;
    let totalSuccessful = 0;
    let totalDuplicates = 0;
    let totalErrors = 0;

    try {
      for (let i = 0; i < files.length; i += BATCH_SIZE) {
        const batch = files.slice(i, i + BATCH_SIZE);
        const batchNum = Math.floor(i / BATCH_SIZE) + 1;
        const totalBatches = Math.ceil(files.length / BATCH_SIZE);
        
        setUploadProgress({ current: i, total: files.length });
        toast.loading(`Processando lote ${batchNum} de ${totalBatches}... (${i}/${files.length} arquivos)`);

        const fileContents = await Promise.all(
          batch.map(async (file) => {
            const content = await file.text();
            return {
              fileName: file.name,
              content: btoa(unescape(encodeURIComponent(content))),
            };
          })
        );

        const result = await uploadMutation.mutateAsync({
          files: fileContents,
        });

        totalSuccessful += result.successful;
        totalDuplicates += result.duplicates;
        totalErrors += result.errors;
      }

      setUploadProgress({ current: files.length, total: files.length });
      
      const successMsg = totalSuccessful > 0 ? `✅ ${totalSuccessful} arquivo(s) processado(s)` : '';
      const duplicateMsg = totalDuplicates > 0 ? `⚠️ ${totalDuplicates} duplicado(s)` : '';
      const errorMsg = totalErrors > 0 ? `❌ ${totalErrors} erro(s)` : '';
      
      const messages = [successMsg, duplicateMsg, errorMsg].filter(Boolean);
      const finalMessage = messages.length > 0 
        ? `Carregamento Concluido!\n${messages.join(' | ')}`
        : 'Nenhum arquivo foi processado';
      
      toast.success(finalMessage, { duration: 5000 });

      setFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      refetchCount();
    } catch (error) {
      toast.error("Erro ao fazer upload dos arquivos");
      console.error(error);
    } finally {
      setIsUploading(false);
      setUploadProgress({ current: 0, total: 0 });
    }
  };

  const progressPercent = uploadProgress.total > 0 
    ? Math.round((uploadProgress.current / uploadProgress.total) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Upload de XMLs</h1>
          <p className="text-muted-foreground mt-2">Envie arquivos de NF-e para processamento</p>
        </div>
        <Button
          variant={showManagement ? "default" : "outline"}
          onClick={() => setShowManagement(!showManagement)}
        >
          {showManagement ? "Voltar ao Upload" : "Gerenciar XMLs"}
        </Button>
      </div>

      {/* Gerenciamento de XMLs */}
      {showManagement ? (
        <XmlManagement onXmlDeleted={() => refetchCount()} />
      ) : (
        <>
      {/* Filtro de Período e Contagem */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtro de Período</CardTitle>
          <CardDescription>Visualize a contagem de XMLs carregados em um período</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Botões de período rápido */}
          <PeriodFilterButtons
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Data Inicial</Label>
              <Input
                id="startDate"
                type="date"
                value={format(startDate, "yyyy-MM-dd")}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [year, month, day] = e.target.value.split('-').map(Number);
                  const newDate = new Date(year, month - 1, day, 0, 0, 0, 0);
                  setStartDate(newDate);
                }}
              />
            </div>
            <div>
              <Label htmlFor="endDate">Data Final</Label>
              <Input
                id="endDate"
                type="date"
                value={format(endDate, "yyyy-MM-dd")}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [year, month, day] = e.target.value.split('-').map(Number);
                  const newDate = new Date(year, month - 1, day, 23, 59, 59, 999);
                  setEndDate(newDate);
                }}
              />
            </div>
          </div>

          {/* Contagem de XMLs */}
          <div className="bg-muted rounded-lg p-4 flex items-center gap-3">
            {isLoadingCount ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Carregando contagem...</p>
                </div>
              </>
            ) : (
              <>
                <FileText className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-lg">{xmlCountData?.count || 0} XMLs</p>
                  <p className="text-sm text-muted-foreground">
                    carregados no período de {format(startDate, "dd/MM/yyyy")} a {format(endDate, "dd/MM/yyyy")}
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle>Enviar Arquivos XML</CardTitle>
          <CardDescription>Selecione um ou mais arquivos de NF-e para processar</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Drop Zone */}
          <div
            className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Arraste arquivos aqui ou clique para selecionar</h3>
            <p className="text-sm text-muted-foreground mb-4">Apenas arquivos .xml são aceitos</p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xml"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium">Arquivos selecionados ({files.length})</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveFile(index)}
                      disabled={isUploading}
                    >
                      Remover
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {isUploading && uploadProgress.total > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progresso do upload</span>
                <span>{progressPercent}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                {uploadProgress.current} de {uploadProgress.total} arquivos processados
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button
              variant="outline"
              onClick={() => {
                setFiles([]);
                if (fileInputRef.current) {
                  fileInputRef.current.value = "";
                }
              }}
              disabled={files.length === 0 || isUploading}
            >
              Limpar
            </Button>
            <Button
              onClick={handleUpload}
              disabled={files.length === 0 || isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Enviar {files.length > 0 ? `(${files.length})` : ""}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Validação Automática</p>
              <p className="text-muted-foreground">
                Arquivos são validados quanto à estrutura XML e deduplicação automática
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Processamento de Itens</p>
              <p className="text-muted-foreground">
                Todos os produtos são extraídos e agrupados por SKU canônico
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Identificação de Marketplace</p>
              <p className="text-muted-foreground">
                Sistema detecta automaticamente Amazon, Mercado Livre, Shopee e outros
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Processamento em Lotes</p>
              <p className="text-muted-foreground">
                Arquivos são processados em lotes de 50 para evitar travamento do navegador
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
}
