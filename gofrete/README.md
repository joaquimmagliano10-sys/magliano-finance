# Gofrete — protótipo

App de fretes e mudanças sob demanda, no modelo dos apps de corrida: o cliente pede, os fretistas
mandam propostas, o cliente escolhe e a plataforma fica com uma comissão sobre o valor combinado.

Abra `index.html` no navegador.

Arquivos: `index.html` (app de cliente e fretista), `admin/index.html` (painel administrativo, separado do app),
`app.js` e `app.css` (código e estilo usados pelos dois). Contas de administrador só entram pelo painel. Tudo funciona sem servidor (os dados ficam no `localStorage`).

## Mapa (igual app de corrida)
- Coleta e entrega são escolhidas num mapa de tela cheia: busca de endereço, pino fixo no centro
  (arraste o mapa para ajustar), botão "Minha localização" e campo de número/complemento
- Ruas: OpenStreetMap (via Leaflet). Busca e endereço do pino: Photon. Rota e km: OSRM
- O mapa real só carrega com o site publicado na internet (ex.: GitHub Pages). Na prévia dentro do
  Claude o acesso a esses serviços é bloqueado, e o app usa um modo simplificado (endereço digitado)
- Esses serviços gratuitos são para teste. Para lançar, trocar por Google Maps Platform, Mapbox ou
  MapTiler (com chave de API) por causa dos limites de uso

## Contas de demonstração (senha 1234)
- `cliente@demo`: pede fretes e mudanças, recebe propostas, acompanha no mapa, avalia
- `fretista@demo`: van com 1,5 t e 9,8 m³; vê pedidos compatíveis, aceita ou manda contraproposta, conclui com PIN
- `admin@demo`: receita da plataforma, aprovação de fretistas, ajuste da comissão

Contas da equipe (senha `gofrete123`): `motorista@gofrete.com` (fretista com Hyundai HR, 2 t, faz mudança) e `adm@gofrete.com` (administrador).

Dica: abra duas abas (uma de cliente e outra de fretista) para ver os dois lados conversando.
Fretistas e clientes "robôs" simulam o restante do mercado.

## O que já está no protótipo
- Cadastro de cliente (com checagem de CPF) e de fretista (CNH e categoria, veículo, placa, carga máxima em kg,
  medidas do baú → m³, ajudantes, faz mudança ou não, documentos)
- 7 veículos (moto, carro, utilitário, van, caminhão leve HR/Bongo/VUC, 3/4, toco) + mudança em 5 tamanhos
  (ajudantes, andares de escada, montagem, embalagem)
- Preço sugerido automático (base + km + ajudantes + extras); o cliente faz a oferta
- Fretista só vê pedidos da mesma categoria do veículo em uso e que cabem nele (peso, volume, ajudantes, mudança)
- Aprovação automática do fretista (sem o administrador): o app confere CPF (dígitos e duplicidade), idade mínima de 18 anos,
  CNH (dígitos, validade, duplicidade e categoria para o veículo), placa (formato e duplicidade), ano do veículo (sem limite de idade)
  e se selfie, CNH, CRLV e foto do veículo foram enviados. Comparação de rosto e antecedentes são simulados no protótipo:
  na versão real usar serviços como Serpro Datavalid, Unico, idwall ou BigDataCorp. Veículo novo passa pela mesma conferência
- Fretista pode ter vários veículos: adiciona, edita, apaga e escolhe qual está usando (a CNH precisa permitir o tipo)
- Aceite direto ou contraproposta; o cliente escolhe entre as propostas
- Etapas da viagem: confirmado → a caminho → carregando → em trânsito → entregue (com PIN)
- Aba "Viagem atual" separada do histórico ("Minhas viagens"). Durante uma viagem o fretista vê os pedidos, mas só aceita
  outro depois de coletar e passar da metade do caminho até a entrega (o novo entra como "próxima viagem", uma por vez)
- GPS do celular sempre ligado para o fretista online ou em viagem (sem simulação). "Finalizar entrega" só libera a até 300 m
  do destino. Durante a viagem o fretista só vê as abas "Pedidos" e "Viagem atual"
- Localização pedida pelo próprio celular (janela de permissão do aparelho) assim que qualquer pessoa abre o site; quem já permitiu não é perguntado de novo. Se negar, o app mostra como liberar.
  O mapa abre na região da pessoa (última posição fica guardada no aparelho) e mostra a bolinha "Você"
- Ao entrar, o fretista vê um aviso pedindo para ativar a localização (com instruções para Android e iPhone se estiver
  bloqueada). O cliente recebe um convite opcional para o mapa já abrir onde ele está
- Região de 70 km: o cliente só pede frete com a coleta a até 70 km de onde está, e o fretista só vê e aceita pedidos com a
  coleta a até 70 km dele (pelo GPS). O mapa mostra a pessoa ("Você"), a área de 70 km e tem botão "Minha localização"
- Pedidos de teste: aparecem sozinhos perto da localização do fretista (sempre que há menos de 3 compatíveis) e pelo botão
  "Gerar pedidos de teste"; somem depois de 40 minutos sem ninguém aceitar
- Chat, avaliação, carteira do fretista com saque Pix (simulado)
- Painel do dono: receita, valor movimentado, repasses, comissão por veículo; comissão configurável
  (% descontada do fretista ou somada ao cliente, com valor mínimo)

## Funções adicionadas na lista de melhorias
- **Instalável na tela de início** (ícone, nome e tela cheia) e funciona com internet fraca (`manifest.webmanifest`, `sw.js`)
- **Notificações e som**: nova proposta, pedido novo perto do fretista, mudança de etapa, mensagem, cancelamento, relato respondido.
  Aparecem como notificação do celular quando o Gofrete está aberto em segundo plano (no iPhone, só instalado na tela de início).
  Notificação com o app fechado depende do servidor
- **Pedido novo com 20 segundos** para aceitar, com som e vibração
- **Filtros do fretista**: distância até a coleta, valor mínimo, só fretes ou só mudanças
- **Waze / Google Maps** na viagem atual (até a coleta e depois até a entrega)
- **Fotos da carga** no pedido (até 3) e **foto obrigatória da entrega** junto com o PIN
- **Tempo estimado** de chegada à coleta e de entrega (pelo GPS do fretista, ~25 km/h)
- **Link de acompanhamento** (`#rastreio-ID`); entre celulares diferentes depende do servidor
- **Taxa de cancelamento** com o fretista a caminho: 15% do valor, mínimo R$ 15 (80% para o fretista)
- **Indicação** (cliente e fretista): código GOxxxx; quem indica ganha R$ 10 a cada 10 amigos que concluírem o primeiro frete ou entrega; o amigo cliente ganha R$ 10 no primeiro frete
- **Avaliação do cliente** pelo fretista; **aviso de CNH vencendo** (30 dias) e bloqueio se vencida
- **Ganhos da semana** em gráfico e **meta diária**
- **Tarifa dinâmica** (pico, noite, chuva e regiões) configurada no painel
- **Central de problemas**: cliente ou fretista relata, o administrador responde e pode reembolsar
- **Gofrete Pro** (R$ 49,90/mês, simulado): comissão de 10%, pedidos novos 30 s antes e selo Pro
- **Relatórios**: receita por origem, fretes por dia, regiões e fretistas que mais entregaram

## Modelo de comissão
Valor combinado V, comissão c%:
- **Descontada (padrão, igual Uber):** cliente paga V, fretista recebe V − c%, plataforma fica com c%
- **Acrescida:** fretista recebe V, cliente paga V + c%

Para funcionar de verdade o pagamento precisa passar pela plataforma, com split automático
(Mercado Pago, Pagar.me, Asaas, Iugu ou Stripe Connect fazem isso) e valor retido até a entrega.

## Próximos passos para virar produto
1. Backend e banco de dados (ex.: Supabase ou Firebase) com login de verdade e senhas criptografadas
2. Localização do fretista em tempo real (GPS do celular dele) e mapas com chave própria (Google/Mapbox)
3. Gateway de pagamento com split e conta digital dos fretistas
4. Notificações push e app instalável (PWA, depois React Native ou Flutter)
5. Jurídico: termos de uso e privacidade (LGPD), seguro de carga, checagem de antecedentes e
   exigência de RNTRC/ANTT para quem faz transporte remunerado de carga
