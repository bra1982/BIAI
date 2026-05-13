import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";
import { BarChart3, Upload, TrendingUp, Settings, Key, FileText, ArrowRight, Zap, Target, Database } from "lucide-react";

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center space-y-6 max-w-md">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-gray-900">BIAI</h1>
            <p className="text-xl text-gray-600">Business Intelligence AI</p>
          </div>
          <p className="text-gray-600">
            Análise completa de vendas a partir de XMLs de notas fiscais eletrônicas brasileiras
          </p>
          <Button size="lg" onClick={() => (window.location.href = getLoginUrl())}>
            Fazer Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header com Saudação */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <h1 className="text-3xl font-bold">Bem-vindo ao BIAI, {user?.name}! 👋</h1>
        <p className="text-blue-100 mt-2">
          Análise inteligente de vendas em tempo real. Comece explorando seus dados abaixo.
        </p>
      </div>

      {/* Ações Principais - 5 Colunas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Dashboard */}
        <Link href="/dashboard">
          <Card className="cursor-pointer hover:shadow-lg hover:border-blue-400 transition-all h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <BarChart3 className="h-6 w-6 text-blue-600" />
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
              <CardTitle className="text-base mt-2">Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Faturamento, custos e margens
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Upload de XMLs */}
        <Link href="/upload">
          <Card className="cursor-pointer hover:shadow-lg hover:border-green-400 transition-all h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <Upload className="h-6 w-6 text-green-600" />
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
              <CardTitle className="text-base mt-2">Upload XMLs</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Envie NF-e para processar
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Curva ABC */}
        <Link href="/curva-abc">
          <Card className="cursor-pointer hover:shadow-lg hover:border-amber-400 transition-all h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <TrendingUp className="h-6 w-6 text-amber-600" />
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
              <CardTitle className="text-base mt-2">Curva ABC</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Análise de produtos
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Relatórios */}
        <Link href="/relatorios">
          <Card className="cursor-pointer hover:shadow-lg hover:border-purple-400 transition-all h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <FileText className="h-6 w-6 text-purple-600" />
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
              <CardTitle className="text-base mt-2">Relatórios</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Análise por CNPJ e marketplace
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Mapeamento de SKUs */}
        <Link href="/sku-mapping">
          <Card className="cursor-pointer hover:shadow-lg hover:border-indigo-400 transition-all h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <Key className="h-6 w-6 text-indigo-600" />
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
              <CardTitle className="text-base mt-2">SKU Mapping</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Cadastre SKUs alternativos
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Seção de Destaques - 3 Colunas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Começar Rápido */}
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              <CardTitle>Começar Rápido</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <p className="text-sm font-medium">1. Envie seus XMLs</p>
              <Link href="/upload">
                <Button size="sm" variant="outline" className="w-full">
                  Ir para Upload
                </Button>
              </Link>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">2. Visualize no Dashboard</p>
              <Link href="/dashboard">
                <Button size="sm" variant="outline" className="w-full">
                  Ir para Dashboard
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Análises Principais */}
        <Card className="border-l-4 border-l-amber-600">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-amber-600" />
              <CardTitle>Análises Principais</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-medium">Produtos Rentáveis</p>
              <p className="text-xs text-muted-foreground">Identifique seus top sellers</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Marketplaces</p>
              <p className="text-xs text-muted-foreground">Compare performance por canal</p>
            </div>
            <Link href="/relatorios">
              <Button size="sm" className="w-full" variant="outline">
                Ver Relatórios
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Card 3: Funcionalidades */}
        <Card className="border-l-4 border-l-green-600">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-green-600" />
              <CardTitle>Funcionalidades</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-start gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-green-600 mt-1.5 flex-shrink-0" />
              <p className="text-sm">Processamento automático de XMLs</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-green-600 mt-1.5 flex-shrink-0" />
              <p className="text-sm">Análise de Curva ABC</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-green-600 mt-1.5 flex-shrink-0" />
              <p className="text-sm">Relatórios detalhados</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-green-600 mt-1.5 flex-shrink-0" />
              <p className="text-sm">Mapeamento de SKUs</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dicas e Informações */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex gap-3">
          <div className="text-blue-600 mt-1">💡</div>
          <div>
            <h3 className="font-medium text-blue-900">Dica: Comece pelo Upload</h3>
            <p className="text-sm text-blue-700 mt-1">
              Se é sua primeira vez, comece enviando seus arquivos de NF-e. O sistema processará automaticamente e você verá os dados no Dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
