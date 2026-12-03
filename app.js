/* ============================================================
   Tech Hub · Monitor da Esteira & Tela de Transições (IS Watch)
   Protótipo Clicável Funcional (Sem Back-end)
   ============================================================ */

(function () {
  'use strict';

  // 9 Etapas Oficiais da Esteira de Aquisição (ordem exata do Diagnóstico)
  const OFFICIAL_STAGES = [
    {
      num: 1,
      name: 'Reconhecimento',
      owner: 'Cliente',
      system: 'Hub',
      input: 'Remessa + lastro',
      output: 'Operação entra no sistema'
    },
    {
      num: 2,
      name: 'Validação',
      owner: 'Sistema',
      system: 'Hub',
      input: 'Dados da operação',
      output: 'Operação validada'
    },
    {
      num: 3,
      name: 'Consultor',
      owner: 'Consultor do fundo',
      system: 'Hub',
      input: 'Operação validada',
      output: 'Aprovação do consultor'
    },
    {
      num: 4,
      name: 'Gestor',
      owner: 'Gestão',
      system: 'Hub',
      input: 'Operação',
      output: 'Aprovação da gestão'
    },
    {
      num: 5,
      name: 'Registro',
      owner: 'Automática',
      system: 'Hub / QCertifica',
      input: 'Operação aprovada',
      output: 'Operação registrada'
    },
    {
      num: 6,
      name: 'Formalização',
      owner: 'Clientes, gestão',
      system: 'Plataformas de assinatura (ClickSign)',
      input: 'Operação registrada',
      output: 'Termo assinado'
    },
    {
      num: 7,
      name: 'Custodiante',
      owner: 'Time de custódia',
      system: 'Hub',
      input: 'Termo assinado, documentos e lastro da operação',
      output: 'Documentos conferidos'
    },
    {
      num: 8,
      name: 'Liquidação',
      owner: 'Automática',
      system: 'Hub + API bancária',
      input: 'Operação liberada',
      output: 'Pagamento'
    },
    {
      num: 9,
      name: 'Estoque',
      owner: 'Automática',
      system: 'Hub',
      input: 'Operação liquidada',
      output: 'Operação incorporada no estoque'
    }
  ];

  // Cenários Iniciais (Verde, Amarelo intermediário > SLA, Vermelho falhado, Em andamento)
  function getInitialOperations() {
    return [
      {
        id: 'OP-8841',
        fundo: 'FIDC Recebíveis Sul I',
        cedente: 'Distribuidora Atlântico Sul Ltda',
        valor: 485000.0,
        stage: 6,
        partner: 'ClickSign',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 19,
        shortDiag: 'Parada há 19 min na Formalização: retorno do webhook da ClickSign sem resposta (HTTP 502).',
        diagTitle: 'Retorno da ClickSign retido (HTTP 502)',
        diagDescription:
          'O termo de cessão já foi assinado pelo cedente na ClickSign, mas o webhook de confirmação não chegou ao Tech Hub dentro do tempo esperado (retornando HTTP 502 Bad Gateway nas tentativas automáticas). Sem o estado amarelo, o time de IS só descobriria quando o cliente cobrasse no WhatsApp.',
        missingItems: [
          'Confirmação do webhook de termo assinado (envelope env_91f0c4a2) pela ClickSign',
          'Reprocessamento técnico do callback no serviço de Formalização para liberar a etapa 7 (Custodiante)'
        ],
        recommendedAction:
          'O time de IS não consegue destravar erros 502 de webhook diretamente. Abra um ticket para Tech nesta tela mesmo — o contexto completo e o log JSON já vão preenchidos.',
        canRetry: false,
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 3, 4, 2],
        log: {
          event: 'clicksign.document.signed_callback',
          httpStatus: '502 Bad Gateway',
          errorCode: 'WHK_CLICKSIGN_502_UPSTREAM',
          attempts: '3 retentativas em fila',
          timestamp: '2026-12-03T09:18:14-03:00',
          payload: {
            operation_id: 'OP-8841',
            fund_code: 'FIDC-RECSUL-01',
            stage: '6_FORMALIZACAO',
            provider: 'CLICKSIGN',
            envelope_id: 'env_91f0c4a2-8841',
            http_status: 502,
            error_code: 'WHK_CLICKSIGN_502_UPSTREAM',
            message: 'Bad Gateway receiving signed document callback from ClickSign',
            elapsed_minutes: 19,
            alert_level: 'YELLOW_SLA_EXCEEDED'
          }
        }
      },
      {
        id: 'OP-8838',
        fundo: 'FIDC Crédito Ágil',
        cedente: 'Metalúrgica Paulista S.A.',
        valor: 1120500.0,
        stage: 8,
        partner: 'Santander API',
        outageGroup: 'SANTANDER_API_DOWN',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 26,
        shortDiag: 'API Santander caiu (HTTP 503): nenhuma operação Santander consegue liquidar.',
        diagTitle: 'Queda na API Bancária do Santander — Liquidação bloqueada',
        diagDescription:
          'A API bancária do Santander está fora do ar retornando HTTP 503. Nenhuma transação que utiliza o Santander está conseguindo concluir a etapa de Liquidação no momento — todas travaram.',
        missingItems: [
          'Restabelecimento da API bancária do Santander (instabilidade externa no Santander)',
          'Reprocessamento automático da fila de liquidação acumulada (chave de idempotência garante zero pagamento duplicado)'
        ],
        recommendedAction:
          'Não é erro isolado desta operação nem falha interna do Hub. Comunique preventivamente os clientes afetados, acompanhe o retorno da API do Santander e use o botão abaixo para reprocessar a fila inteira assim que o banco voltar — ou abra um único ticket de incidente para Tech.',
        canRetry: true,
        retryActionLabel: 'Reprocessar fila Santander',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 2, 3, 2, 5, 4],
        log: {
          event: 'bank.settlement.santander_api_down',
          httpStatus: '503 Service Unavailable',
          errorCode: 'SANTANDER_API_UNAVAILABLE',
          attempts: '3/3 (em fila de contingência)',
          timestamp: '2026-12-03T09:11:40-03:00',
          payload: {
            operation_id: 'OP-8838',
            fund_code: 'FIDC-CRED-AGIL',
            stage: '8_LIQUIDACAO',
            bank: 'SANTANDER',
            incident_id: 'INC-SANTANDER',
            idempotency_key: 'settle_8838_20261203',
            http_status: 503,
            timeout_ms: 720000,
            queue_position: 1,
            affected_operations_in_queue: 3,
            error_code: 'SANTANDER_API_UNAVAILABLE',
            message: 'Santander Bank Settlement API unreachable; all Santander operations queued'
          }
        }
      },
      {
        id: 'OP-8843',
        fundo: 'FIDC Recebíveis Sul I',
        cedente: 'Transportadora Nova Rota Ltda',
        valor: 540000.0,
        stage: 8,
        partner: 'Santander API',
        outageGroup: 'SANTANDER_API_DOWN',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 21,
        shortDiag: 'API Santander caiu (HTTP 503): parada na fila de liquidação do Santander.',
        diagTitle: 'Queda na API Bancária do Santander — Liquidação bloqueada',
        diagDescription:
          'Esta operação concluiu todas as 7 etapas anteriores em Verde, mas ficou parada em 8. Liquidação devido à queda geral da API do Santander. Todas as transações que dependem do Santander estão retidas em Amarelo até o retorno da API.',
        missingItems: [
          'Restabelecimento da API bancária do Santander (API do Santander fora do ar)',
          'Liberação da fila de liquidação Santander (posição #2) para concluir o pagamento e avançar para Estoque'
        ],
        recommendedAction:
          'Mesmo incidente externo da OP-8838. Não precisa abrir tickets separados por operação — use o reprocessamento da fila Santander ou acompanhe o ticket único do incidente.',
        canRetry: true,
        retryActionLabel: 'Reprocessar fila Santander',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 2, 2, 2, 4, 3],
        log: {
          event: 'bank.settlement.santander_api_down',
          httpStatus: '503 Service Unavailable',
          errorCode: 'SANTANDER_API_UNAVAILABLE',
          attempts: '2/3 (em fila de contingência)',
          timestamp: '2026-12-03T09:16:05-03:00',
          payload: {
            operation_id: 'OP-8843',
            fund_code: 'FIDC-RECSUL-01',
            stage: '8_LIQUIDACAO',
            bank: 'SANTANDER',
            incident_id: 'INC-SANTANDER',
            idempotency_key: 'settle_8843_20261203',
            http_status: 503,
            queue_position: 2,
            affected_operations_in_queue: 3,
            error_code: 'SANTANDER_API_UNAVAILABLE',
            message: 'Santander Bank Settlement API unreachable; all Santander operations queued'
          }
        }
      },
      {
        id: 'OP-8846',
        fundo: 'FIDC Recebíveis II',
        cedente: 'Distribuidora Brasil Central S.A.',
        valor: 310750.0,
        stage: 8,
        partner: 'Santander API',
        outageGroup: 'SANTANDER_API_DOWN',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 15,
        shortDiag: 'API Santander caiu (HTTP 503): parada na fila de liquidação do Santander.',
        diagTitle: 'Queda na API Bancária do Santander — Liquidação bloqueada',
        diagDescription:
          'Operação liberada pelo Custodiante há 15 minutos, mas impossibilitada de liquidar porque a API do Santander está indisponível. O alerta Amarelo já informa ao time de IS que se trata de queda do banco, eliminando investigação manual no Metabase.',
        missingItems: [
          'Retorno da API do Santander para processar a TED',
          'Reprocessamento da fila acumulada de liquidação (posição #3) para avançar à etapa 9 (Estoque)'
        ],
        recommendedAction:
          'Acompanhe o restabelecimento do Santander e reprocessamento em lote abaixo, ou abra um único ticket de incidente para N2 Tech.',
        canRetry: true,
        retryActionLabel: 'Reprocessar fila Santander',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 3, 2, 2, 5, 3],
        log: {
          event: 'bank.settlement.santander_api_down',
          httpStatus: '503 Service Unavailable',
          errorCode: 'SANTANDER_API_UNAVAILABLE',
          attempts: '2/3 (em fila de contingência)',
          timestamp: '2026-12-03T09:22:18-03:00',
          payload: {
            operation_id: 'OP-8846',
            fund_code: 'FIDC-REC-02',
            stage: '8_LIQUIDACAO',
            bank: 'SANTANDER',
            incident_id: 'INC-SANTANDER',
            idempotency_key: 'settle_8846_20261203',
            http_status: 503,
            queue_position: 3,
            affected_operations_in_queue: 3,
            error_code: 'SANTANDER_API_UNAVAILABLE',
            message: 'Santander Bank Settlement API unreachable; all Santander operations queued'
          }
        }
      },
      {
        id: 'OP-8834',
        fundo: 'FIDC Recebíveis II',
        cedente: 'Agropecuária Cerrado Forte Ltda',
        valor: 342800.0,
        stage: 5,
        partner: 'QCertifica',
        status: 'travada_sla',
        detection: 'reactive',
        minutesStuck: 34,
        shortDiag: 'Parada há 34 min no Registro: remessa fechou no Hub mas não disparou p/ QCertifica.',
        diagTitle: 'Remessa fechada sem envio à QCertifica',
        diagDescription:
          'A operação foi aprovada pelo Consultor e pelo Gestor e teve a remessa fechada no Tech Hub, mas o disparo automático para a registradora QCertifica não ocorreu. Antes do alerta amarelo, o cliente precisou cobrar no WhatsApp.',
        missingItems: [
          'Envio da requisição do lote fechado (#REM-4092) para a registradora QCertifica',
          'Protocolo de registro confirmado para liberar a etapa 6 (Formalização)'
        ],
        recommendedAction:
          'Acione "Reenviar remessa p/ QCertifica" abaixo para disparar o lote agora. Caso o registro não confirme, abra um ticket para N2 Tech.',
        canRetry: true,
        retryActionLabel: 'Reenviar remessa p/ QCertifica',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [2, 1, 4, 3],
        log: {
          event: 'registrar.qcertifica.batch_dispatch',
          httpStatus: 'Não enviado ',
          errorCode: 'QCERT_DISPATCH_NOT_TRIGGERED',
          attempts: '0 tentativas',
          timestamp: '2026-12-03T09:03:12-03:00',
          payload: {
            operation_id: 'OP-8834',
            fund_code: 'FIDC-REC-02',
            stage: '5_REGISTRO',
            registrar: 'QCERTIFICA',
            batch_id: 'REM-4092',
            dispatch_status: 'NOT_SENT',
            error_code: 'QCERT_DISPATCH_NOT_TRIGGERED',
            message: 'Remittance batch closed in Tech Hub without outbound QCertifica request'
          }
        }
      },
      {
        id: 'OP-8840',
        fundo: 'FIDC Recebíveis Sul I',
        cedente: 'Indústria Metalmecânica Sul S.A.',
        valor: 625000.0,
        stage: 6,
        partner: 'ClickSign',
        status: 'erro_webhook',
        detection: 'proactive',
        minutesStuck: 16,
        shortDiag: 'Falhou (Vermelho): erro HTTP 500 definitivo no parser do webhook ClickSign ↔ Hub.',
        diagTitle: 'Etapa Falhou — Erro HTTP 500 definitivo no webhook de Formalização',
        diagDescription:
          'O endpoint do Tech Hub rejeitou definitivamente o retorno de assinatura da ClickSign com HTTP 500 Internal Server Error após esgotar todas as tentativas automáticas (campo signer_cpf ausente no payload). Este é o estado Vermelho que já existe no sistema quando a transição quebra.',
        missingItems: [
          'Correção do parser de webhook no serviço de Formalização para aceitar o payload da ClickSign',
          'Reexecução do evento falhado pela engenharia para mover a operação à etapa 7 (Custodiante)'
        ],
        recommendedAction:
          'Falha definitiva de engenharia. Abra o ticket estruturado para Tech.',
        canRetry: false,
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 2, 3, 2],
        log: {
          event: 'clicksign.webhook.term_signed',
          httpStatus: '500 Internal Server Error',
          errorCode: 'HUB_WHK_PARSER_500',
          attempts: '3/3 falhas definitivas',
          timestamp: '2026-12-03T09:21:04-03:00',
          payload: {
            operation_id: 'OP-8840',
            fund_code: 'FIDC-RECSUL-01',
            stage: '6_FORMALIZACAO',
            provider: 'CLICKSIGN',
            http_status: 500,
            error_code: 'HUB_WHK_PARSER_500',
            exception: 'NullPointerException: signer_cpf missing in webhook metadata',
            retry_exhausted: true
          }
        }
      },
      {
        id: 'OP-8845',
        fundo: 'FIDC Recebíveis Sul I',
        cedente: 'Logística Expressa Nacional Ltda',
        valor: 218400.0,
        stage: 8,
        partner: 'Bradesco API',
        status: 'em_andamento',
        detection: 'normal',
        minutesStuck: 4,
        shortDiag: 'Em andamento na Liquidação via Bradesco (4 min — dentro do tempo esperado).',
        diagTitle: 'Transição em andamento (Bradesco API)',
        diagDescription:
          'Todas as 7 etapas anteriores foram concluídas em Verde. A instrução de pagamento foi enviada à API do Bradesco há 4 minutos e segue dentro do tempo esperado. Use "+10 min na etapa" acima para demonstrar o disparo automático do estado Amarelo.',
        missingItems: [
          'Aguardando retorno padrão da API bancária Bradesco'
        ],
        recommendedAction:
          'Nenhuma ação necessária enquanto estiver dentro do tempo esperado. Se ultrapassar o limite configurado, mudará automaticamente para Amarelo com diagnóstico pronto.',
        canRetry: false,
        retryActionLabel: 'Reprocessar liquidação (Bradesco)',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Média',
        ticketId: null,
        stageDurations: [1, 1, 2, 2, 2, 4, 3],
        log: {
          event: 'bank.settlement.processing',
          httpStatus: '202 Accepted',
          errorCode: 'NONE',
          attempts: '1/1',
          timestamp: '2026-12-03T09:33:10-03:00',
          payload: {
            operation_id: 'OP-8845',
            fund_code: 'FIDC-RECSUL-01',
            stage: '8_LIQUIDACAO',
            bank: 'BRADESCO',
            http_status: 202,
            status: 'PROCESSING',
            elapsed_minutes: 4
          }
        }
      },
      {
        id: 'OP-8829',
        fundo: 'FIDC Crédito Ágil',
        cedente: 'Indústria Têxtil Vale Verde S.A.',
        valor: 690000.0,
        stage: 9,
        partner: 'Tech Hub (Estoque)',
        status: 'concluida',
        detection: 'normal',
        minutesStuck: 0,
        shortDiag: 'Todas as 9 etapas concluídas em Verde — incorporada ao estoque do fundo.',
        diagTitle: 'Operação concluída — Todas as 9 transições em Verde',
        diagDescription:
          'Ciclo completo das 9 etapas finalizado sem travamentos ou erros de webhook. Pagamento confirmado via Bradesco e direitos creditórios incorporados ao estoque do fundo.',
        missingItems: [],
        recommendedAction: 'Operação finalizada com sucesso. Nenhuma intervenção necessária.',
        canRetry: false,
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Média',
        ticketId: null,
        stageDurations: [1, 1, 3, 4, 2, 6, 4, 5, 2],
        log: {
          event: 'inventory.operation.incorporated',
          httpStatus: '200 OK',
          errorCode: 'NONE',
          attempts: '1/1',
          timestamp: '2026-12-03T08:48:03-03:00',
          payload: {
            operation_id: 'OP-8829',
            fund_code: 'FIDC-CRED-AGIL',
            stage: '9_ESTOQUE',
            status: 'INCORPORATED',
            total_cycle_minutes: 28,
            settled_amount_brl: 690000.0
          }
        }
      }
    ];
  }

  // Cenários disparados pelo botão "Simular novo travamento"
  function getSimulatedIncidentsQueue() {
    return [
      {
        id: 'OP-8852',
        fundo: 'FIDC Recebíveis Sul I',
        cedente: 'TechParts Componentes Industriais Ltda',
        valor: 830000.0,
        stage: 6,
        partner: 'ClickSign',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 13,
        shortDiag: 'Parada há 13 min na Formalização: assinatura do cedente concluída, mas webhook ClickSign/Hub travou (HTTP 500).',
        diagTitle: 'Formalização entrou em Amarelo (13 min) — Webhook ClickSign/Hub travado',
        diagDescription:
          'Após 13 minutos sem avanço na etapa de Formalização, o monitor disparou automaticamente o estado intermediário Amarelo. O retorno da ClickSign para o Tech Hub está falhando com HTTP 500 antes de concluir a transição para Custodiante.',
        missingItems: [
          'Processamento do callback de termo assinado na integração ClickSign ↔ Hub (HTTP 500)',
          'Intervenção de Tech para liberar a transição da etapa 6 (Formalização) para 7 (Custodiante)'
        ],
        recommendedAction:
          'Detectado proativamente antes do cliente cobrar no WhatsApp. Como é erro de integração, abra o ticket para Tech diretamente nesta tela.',
        canRetry: false,
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 2, 3, 2],
        log: {
          event: 'clicksign.webhook.term_signed',
          httpStatus: '500 Internal Server Error',
          errorCode: 'HUB_WHK_CLICKSIGN_500',
          attempts: '2/3 em fila',
          timestamp: '2026-12-03T09:37:20-03:00',
          payload: {
            operation_id: 'OP-8852',
            fund_code: 'FIDC-RECSUL-01',
            stage: '6_FORMALIZACAO',
            provider: 'CLICKSIGN',
            http_status: 500,
            error_code: 'HUB_WHK_CLICKSIGN_500',
            message: 'Webhook handler error processing signed term callback',
            elapsed_minutes: 13,
            proactive_alert_channel: '#is-alertas-esteira'
          }
        }
      },
      {
        id: 'OP-8855',
        fundo: 'FIDC Recebíveis II',
        cedente: 'Alimentos Serra Dourada S.A.',
        valor: 560200.0,
        stage: 5,
        partner: 'QCertifica',
        status: 'travada_sla',
        detection: 'proactive',
        minutesStuck: 15,
        shortDiag: 'Parada há 15 min no Registro: remessa fechou no Hub sem disparo para a QCertifica.',
        diagTitle: 'Registro entrou em Amarelo (15 min) — Remessa não disparada à QCertifica',
        diagDescription:
          'A remessa fechou no Tech Hub há 15 minutos, mas a requisição para a registradora QCertifica ficou retida na fila local.',
        missingItems: [
          'Disparo do lote fechado (#REM-4105) para a registradora QCertifica'
        ],
        recommendedAction:
          'Use a ação guiada "Reenviar remessa p/ QCertifica" nesta tela para destravar o registro sem abrir ticket.',
        canRetry: true,
        retryActionLabel: 'Reenviar remessa p/ QCertifica',
        defaultSquad: 'N2 Tech',
        defaultPriority: 'Alta',
        ticketId: null,
        stageDurations: [1, 1, 3, 4],
        log: {
          event: 'registrar.qcertifica.batch_dispatch',
          httpStatus: 'Fila retida (0 envios)',
          errorCode: 'QCERT_QUEUE_STALLED',
          attempts: '0 tentativas',
          timestamp: '2026-12-03T09:38:10-03:00',
          payload: {
            operation_id: 'OP-8855',
            fund_code: 'FIDC-REC-02',
            stage: '5_REGISTRO',
            registrar: 'QCERTIFICA',
            batch_id: 'REM-4105',
            dispatch_status: 'STALLED',
            elapsed_minutes: 15
          }
        }
      }
    ];
  }

  // Tickets iniciais
  function getInitialTickets() {
    return [
      {
        id: 'TCK-418',
        opId: 'OP-8812',
        fundo: 'FIDC Recebíveis Sul I',
        stage: 6,
        squad: 'N2 Tech',
        priority: 'Alta',
        title: '[6. Formalização] OP-8812 (FIDC Recebíveis Sul I) — Webhook ClickSign 502',
        summary: 'Callback de assinatura retornou HTTP 502; termo assinado mas operação não avançou para Custodiante.',
        description:
          'Operação: OP-8812\nFundo: FIDC Recebíveis Sul I\nEtapa: 6. Formalização (ClickSign)\nTempo parada: 22 min\n\nDiagnóstico automático:\nWebhook de retorno de assinatura retornou HTTP 502 Bad Gateway após 3 tentativas.\n\nLog Técnico:\n{"event":"clicksign.document.signed_callback","http_status":502,"code":"WHK_CLICKSIGN_502_UPSTREAM"}',
        status: 'em_analise',
        createdAt: '02/12/2026 18:42'
      },
      {
        id: 'TCK-415',
        opId: 'OP-8796',
        fundo: 'FIDC Crédito Ágil',
        stage: 8,
        squad: 'N2 Tech',
        priority: 'Alta',
        title: '[8. Liquidação] OP-8796 (FIDC Crédito Ágil) — Fila por timeout Santander',
        summary: 'API Santander apresentou timeout em lote de 6 operações de liquidação.',
        description:
          'Operação: OP-8796\nFundo: FIDC Crédito Ágil\nEtapa: 8. Liquidação (Hub + API Santander)\nTempo parada: 31 min\n\nDiagnóstico automático:\nTimeout HTTP 504 na API do Santander.\n\nLog Técnico:\n{"bank":"SANTANDER","http_status":504,"timeout_ms":720000}',
        status: 'resolvido',
        createdAt: '02/12/2026 16:15'
      },
      {
        id: 'TCK-411',
        opId: 'OP-8784',
        fundo: 'FIDC Recebíveis II',
        stage: 5,
        squad: 'N2 Tech',
        priority: 'Média',
        title: '[5. Registro] OP-8784 (FIDC Recebíveis II) — Disparo QCertifica falhou',
        summary: 'Remessa fechada no Hub sem envio automático da requisição para a QCertifica.',
        description:
          'Operação: OP-8784\nFundo: FIDC Recebíveis II\nEtapa: 5. Registro (QCertifica)\nTempo parada: 28 min\n\nDiagnóstico automático:\nBatch de remessa fechado sem enfileiramento de envio à QCertifica.\n\nLog Técnico:\n{"registrar":"QCERTIFICA","dispatch_status":"NOT_SENT"}',
        status: 'aberto',
        createdAt: '02/12/2026 14:50'
      },
      {
        id: 'TCK-407',
        opId: 'OP-8761',
        fundo: 'FIDC Agro IV',
        stage: 1,
        squad: 'N2 Tech',
        priority: 'Média',
        title: '[1. Reconhecimento] OP-8761 (FIDC Agro IV) — IP desconhecido na whitelist',
        summary: 'Cedente recebendo HTTP 403 ao subir remessa via API por IP ainda não liberado na whitelist.',
        description:
          'Operação: OP-8761\nFundo: FIDC Agro IV\nEtapa: 1. Reconhecimento (Hub API)\n\nDiagnóstico automático:\nRequisição de entrada bloqueada por firewall (IP 187.45.219.104 fora da whitelist do cliente).\n\nLog Técnico:\n{"http_status":403,"error_code":"IP_NOT_WHITELISTED","source_ip":"187.45.219.104"}',
        status: 'em_analise',
        createdAt: '02/12/2026 11:24'
      }
    ];
  }

  // Estado global da aplicação
  const state = {
    view: 'monitor',
    slaMinutes: 12,
    operations: getInitialOperations(),
    tickets: getInitialTickets(),
    simQueue: getSimulatedIncidentsQueue(),
    nextTicketNum: 419,
    selectedOpId: 'OP-8841',
    selectedStageNum: 6,
    activeTicketDetailId: null,
    lastFlashedOpId: null,
    filters: {
      search: '',
      fundos: [],
      etapa: '',
      status: '',
      kpi: 'all'
    },
    ticketFilters: {
      search: '',
      fundos: [],
      priority: '',
      etapa: '',
      squad: '',
      status: ''
    }
  };

  // ============================================================
  // HELPERS
  // ============================================================
  function formatBRL(val) {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function getStageMeta(num) {
    return OFFICIAL_STAGES.find((s) => s.num === Number(num)) || OFFICIAL_STAGES[0];
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Calcula o status efetivo da operação considerando o SLA dinâmico (X min)
  function getEffectiveStatus(op) {
    if (op.status === 'concluida') return 'concluida';
    if (op.status === 'erro_webhook') return 'erro_webhook';
    if (op.minutesStuck > state.slaMinutes) return 'travada_sla';
    return 'em_andamento';
  }

  // Estado visual de uma etapa específica dentro do fluxo da operação
  function getStageVisualState(op, stageNum) {
    const eff = getEffectiveStatus(op);
    if (eff === 'concluida') return 'green';
    if (stageNum < op.stage) return 'green';
    if (stageNum > op.stage) return 'pending';
    // Etapa atual da operação:
    if (eff === 'erro_webhook') return 'red';
    if (eff === 'travada_sla') return 'yellow';
    return 'progress';
  }

  function statusInfo(status) {
    switch (status) {
      case 'erro_webhook':
        return { label: 'Falhou', cls: 'badge-danger', dot: 'dot-danger' };
      case 'travada_sla':
        return { label: 'Parada', cls: 'badge-warning', dot: 'dot-warning' };
      case 'em_andamento':
        return { label: 'Em andamento', cls: 'badge-info', dot: 'dot-info' };
      case 'concluida':
        return { label: 'Concluída', cls: 'badge-success', dot: 'dot-success' };
      default:
        return { label: status, cls: 'badge-neutral', dot: 'dot-info' };
    }
  }

  function ticketStatusInfo(status) {
    switch (status) {
      case 'aberto':
        return { label: 'Aberto', cls: 'badge-danger' };
      case 'em_analise':
        return { label: 'Em análise Tech', cls: 'badge-warning' };
      case 'resolvido':
        return { label: 'Resolvido', cls: 'badge-success' };
      default:
        return { label: status, cls: 'badge-neutral' };
    }
  }

  function getNowFormatted() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg, 'success'),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg, 'success');
    } catch {
      showToast('Não foi possível copiar automaticamente.', 'warning');
    }
    document.body.removeChild(ta);
  }

  // ============================================================
  // POPULATE SELECT OPTIONS
  // ============================================================
  function populateStageSelects() {
    const opSelect = document.getElementById('filter-etapa');
    const tckSelect = document.getElementById('tck-filter-etapa');
    OFFICIAL_STAGES.forEach((st) => {
      const opt1 = document.createElement('option');
      opt1.value = String(st.num);
      opt1.textContent = `${st.num}. ${st.name}`;
      opSelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = String(st.num);
      opt2.textContent = `${st.num}. ${st.name}`;
      tckSelect.appendChild(opt2);
    });
  }

  function getFundCounts(items) {
    const map = new Map();
    items.forEach((item) => {
      map.set(item.fundo, (map.get(item.fundo) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }

  function renderFundMultiSelect({
    rootId,
    labelId,
    optionsId,
    searchId,
    items,
    selectedList,
    onChange
  }) {
    const root = document.getElementById(rootId);
    const labelEl = document.getElementById(labelId);
    const optionsEl = document.getElementById(optionsId);
    const searchEl = document.getElementById(searchId);

    const fundEntries = getFundCounts(items);
    const validNames = new Set(fundEntries.map(([name]) => name));
    // Keep only funds that still exist
    for (let i = selectedList.length - 1; i >= 0; i--) {
      if (!validNames.has(selectedList[i])) selectedList.splice(i, 1);
    }

    // Update trigger label
    if (selectedList.length === 0) {
      labelEl.textContent = 'Fundos: Todos';
      root.classList.remove('has-selection');
    } else if (selectedList.length === 1) {
      labelEl.textContent = `Fundo: ${selectedList[0]}`;
      root.classList.add('has-selection');
    } else {
      labelEl.textContent = `Fundos: ${selectedList.length} selecionados`;
      root.classList.add('has-selection');
    }

    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const visibleFunds = q
      ? fundEntries.filter(([name]) => name.toLowerCase().includes(q))
      : fundEntries;

    if (visibleFunds.length === 0) {
      optionsEl.innerHTML = `<div class="ms-empty">Nenhum fundo encontrado.</div>`;
      return;
    }

    optionsEl.innerHTML = visibleFunds
      .map(([name, count]) => {
        const isChecked = selectedList.includes(name);
        return `
          <label class="ms-option ${isChecked ? 'checked' : ''}">
            <span class="ms-option-left">
              <input type="checkbox" value="${escapeHtml(name)}" ${isChecked ? 'checked' : ''} />
              <span class="ms-option-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
            </span>
            <span class="ms-option-count">${count}</span>
          </label>
        `;
      })
      .join('');

    optionsEl.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const val = cb.value;
        const idx = selectedList.indexOf(val);
        if (cb.checked && idx === -1) selectedList.push(val);
        else if (!cb.checked && idx !== -1) selectedList.splice(idx, 1);
        onChange();
      });
    });
  }

  function populateFundSelects() {
    renderFundMultiSelect({
      rootId: 'op-fund-multiselect',
      labelId: 'op-fund-label',
      optionsId: 'op-fund-options',
      searchId: 'op-fund-search',
      items: state.operations,
      selectedList: state.filters.fundos,
      onChange: () => {
        populateFundSelects();
        renderKPIs();
        renderPipelineOverview();
        renderOperationsTable();
      }
    });

    renderFundMultiSelect({
      rootId: 'tck-fund-multiselect',
      labelId: 'tck-fund-label',
      optionsId: 'tck-fund-options',
      searchId: 'tck-fund-search',
      items: state.tickets,
      selectedList: state.ticketFilters.fundos,
      onChange: () => {
        populateFundSelects();
        renderTicketsView();
      }
    });
  }

  function closeAllMultiSelects(exceptRootId = null) {
    document.querySelectorAll('.multi-select.open').forEach((ms) => {
      if (exceptRootId && ms.id === exceptRootId) return;
      ms.classList.remove('open');
      const trig = ms.querySelector('.multi-select-trigger');
      if (trig) trig.setAttribute('aria-expanded', 'false');
    });
  }

  function populateTransitionsOpSwitcher() {
    const sw = document.getElementById('tr-op-switcher');
    sw.innerHTML = state.operations
      .map((op) => {
        const eff = getEffectiveStatus(op);
        const icon =
          eff === 'travada_sla' ? '🟡' : eff === 'erro_webhook' ? '🔴' : eff === 'concluida' ? '🟢' : '🔵';
        const st = getStageMeta(op.stage);
        return `<option value="${escapeHtml(op.id)}">${icon} ${escapeHtml(op.id)} · ${escapeHtml(op.fundo)} (${st.num}. ${escapeHtml(st.name)})</option>`;
      })
      .join('');
    if (state.operations.some((o) => o.id === state.selectedOpId)) {
      sw.value = state.selectedOpId;
    }
  }

  // ============================================================
  // RENDER: SIDEBAR & SLA LABELS
  // ============================================================
  function renderSidebar() {
    const yellowOps = state.operations.filter((o) => getEffectiveStatus(o) === 'travada_sla').length;
    const redOps = state.operations.filter((o) => getEffectiveStatus(o) === 'erro_webhook').length;
    const criticalOps = yellowOps + redOps;
    const openTickets = state.tickets.filter((t) => t.status !== 'resolvido').length;

    const critBadge = document.getElementById('sidebar-critical-badge');
    critBadge.textContent = criticalOps;
    critBadge.style.display = criticalOps > 0 ? 'inline-block' : 'none';

    document.getElementById('sidebar-tickets-badge').textContent = openTickets;
  }

  // ============================================================
  // INCIDENTE EXTERNO: QUEDA DA API DO SANTANDER
  // ============================================================
  function getSantanderOutageOps() {
    return state.operations.filter(
      (o) => o.outageGroup === 'SANTANDER_API_DOWN' && getEffectiveStatus(o) === 'travada_sla'
    );
  }

  function renderSantanderIncidentBanner() {
    const banner = document.getElementById('santander-incident-banner');
    const affected = getSantanderOutageOps();

    if (affected.length === 0) {
      banner.hidden = true;
      banner.innerHTML = '';
      return;
    }

    const totalVolume = affected.reduce((sum, o) => sum + o.valor, 0);
    const idsText = affected.map((o) => o.id).join(', ');
    const isFilteringSantander = state.filters.search.trim().toLowerCase() === 'santander';

    banner.hidden = false;
    banner.innerHTML = `
      <div class="incident-banner-left">
        <div class="incident-icon-wrap" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <div>
          <div class="incident-title-row">
            <span class="incident-title">Queda na API do Santander detectada</span>
            <span class="badge badge-warning mono">${affected.length} operações em Amarelo · ${formatBRL(totalVolume)}</span>
          </div>
          <div class="incident-desc">
            Nenhuma transação via <strong>Santander</strong> está conseguindo concluir a etapa <strong>8. Liquidação</strong> (${escapeHtml(idsText)}). Operações via outros bancos seguem liquidando normalmente.
          </div>
        </div>
      </div>

      <div class="incident-actions">
        <button class="btn btn-secondary btn-sm" id="btn-banner-filter-santander">
          ${isFilteringSantander ? 'Mostrar todas' : `Filtrar fila Santander (${affected.length})`}
        </button>
      </div>
    `;

    document.getElementById('btn-banner-filter-santander').addEventListener('click', () => {
      state.filters.search = isFilteringSantander ? '' : 'Santander';
      document.getElementById('filter-search').value = state.filters.search;
      renderAll();
    });
  }

  function handleRecoverSantanderQueue(triggerBtn) {
    const affected = getSantanderOutageOps();
    if (affected.length === 0) return;

    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<span class="spinner"></span> Reprocessando fila (${affected.length})...`;
    }

    setTimeout(() => {
      const timeNow = getNowFormatted().split(' ')[1];
      affected.forEach((op) => {
        op.status = 'em_andamento';
        op.minutesStuck = 1;
        op.canRetry = false;
        op.outageGroup = null;
        op.shortDiag = `API Santander restabelecida — liquidação reprocessada em lote (1 min).`;
        op.diagTitle = `Fila Santander reprocessada após restabelecimento da API`;
        op.diagDescription = `A API bancária do Santander voltou a responder às ${timeNow}. Toda a fila acumulada de ${affected.length} operações foi reenviada com chave de idempotência e saiu do estado Amarelo.`;
        op.missingItems = [`Aguardando confirmação final da TED pelo Santander (previsão: até ${state.slaMinutes} min)`];
        op.recommendedAction =
          'Acompanhar confirmação automática na etapa 8. Liquidação. Se voltar a travar, o monitor alertará novamente.';
        op.log.httpStatus = '202 Accepted (Fila reprocessada)';
        op.log.errorCode = 'SANTANDER_QUEUE_REPROCESSED';
        op.log.timestamp = new Date().toISOString();
        op.log.payload = {
          ...op.log.payload,
          http_status: 202,
          batch_recovered_count: affected.length,
          status: 'REPROCESSING'
        };
      });

      renderAll();
      showToast(
        `API Santander restabelecida! ${affected.length} operações (${affected.map((o) => o.id).join(', ')}) saíram do Amarelo e voltaram para Em andamento.`,
        'success'
      );
    }, 1050);
  }

  // ============================================================
  // RENDER: KPI CARDS & 9-STAGE PIPELINE OVERVIEW
  // ============================================================
  function getFundScopedOperations() {
    const selected = state.filters.fundos;
    if (!selected || selected.length === 0) return state.operations;
    return state.operations.filter((o) => selected.includes(o.fundo));
  }

  function renderKPIs() {
    const ops = getFundScopedOperations();
    const redCount = ops.filter((o) => getEffectiveStatus(o) === 'erro_webhook').length;
    const yellowCount = ops.filter((o) => getEffectiveStatus(o) === 'travada_sla').length;

    const incidents = ops.filter((o) => o.detection === 'proactive' || o.detection === 'reactive');
    const proactiveCount = incidents.filter((o) => o.detection === 'proactive').length;
    const proactivePct = incidents.length ? Math.round((proactiveCount / incidents.length) * 100) : 100;

    document.getElementById('kpi-webhook-count').textContent = redCount;
    document.getElementById('kpi-sla-count').textContent = yellowCount;
    document.getElementById('kpi-proactive-rate').textContent = incidents.length ? `${proactivePct}%` : '—';
    document.getElementById('kpi-proactive-sub').textContent = incidents.length
      ? `${proactiveCount} de ${incidents.length} alertas antes do WhatsApp`
      : 'Nenhum alerta nos fundos selecionados';

    document.querySelectorAll('.kpi-card').forEach((card) => {
      const kpiKey = card.getAttribute('data-kpi-filter');
      card.classList.toggle('active-filter', state.filters.kpi === kpiKey && kpiKey !== 'all');
    });
  }

  function renderPipelineOverview() {
    const container = document.getElementById('pipeline-overview-bar');
    const scopedOps = getFundScopedOperations();
    container.innerHTML = OFFICIAL_STAGES.map((st) => {
      const stageOps = scopedOps.filter((o) => o.stage === st.num);
      const hasDanger = stageOps.some((o) => getEffectiveStatus(o) === 'erro_webhook');
      const hasWarning = stageOps.some((o) => getEffectiveStatus(o) === 'travada_sla');
      const isSelected = state.filters.etapa === String(st.num);

      let cardCls = 'pipe-pill';
      if (hasDanger) cardCls += ' has-danger';
      else if (hasWarning) cardCls += ' has-warning';
      if (isSelected) cardCls += ' selected';

      let countCls = 'pipe-count';
      if (hasDanger) countCls += ' danger';
      else if (hasWarning) countCls += ' warning';
      else if (stageOps.length > 0) countCls += ' ok';

      return `
        <button class="${cardCls}" data-stage-filter="${st.num}">
          <div class="pipe-pill-top">
            <span class="pipe-num">0${st.num}</span>
            <span class="${countCls}">${stageOps.length}</span>
          </div>
          <div class="pipe-name">${escapeHtml(st.name)}</div>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.pipe-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const stageVal = pill.getAttribute('data-stage-filter');
        state.filters.etapa = state.filters.etapa === stageVal ? '' : stageVal;
        document.getElementById('filter-etapa').value = state.filters.etapa;
        renderAll();
      });
    });
  }

  // ============================================================
  // RENDER: VIEW 1 — OPERATIONS TABLE
  // ============================================================
  function getFilteredOperations() {
    const f = state.filters;
    const q = f.search.trim().toLowerCase();

    return state.operations
      .filter((op) => {
        const eff = getEffectiveStatus(op);
        if (f.kpi === 'erro_webhook' && eff !== 'erro_webhook') return false;
        if (f.kpi === 'sla_exceeded' && eff !== 'travada_sla') return false;
        if (f.kpi === 'proactive' && op.detection !== 'proactive') return false;

        if (f.fundos.length > 0 && !f.fundos.includes(op.fundo)) return false;
        if (f.etapa && String(op.stage) !== f.etapa) return false;
        if (f.status && eff !== f.status) return false;

        if (q) {
          const stName = getStageMeta(op.stage).name;
          const haystack = [
            op.id,
            op.fundo,
            op.cedente,
            op.partner,
            op.shortDiag,
            op.diagTitle,
            stName,
            op.log.httpStatus,
            op.log.errorCode
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { travada_sla: 0, erro_webhook: 1, em_andamento: 2, concluida: 3 };
        const ra = rank[getEffectiveStatus(a)];
        const rb = rank[getEffectiveStatus(b)];
        if (ra !== rb) return ra - rb;
        return b.minutesStuck - a.minutesStuck;
      });
  }

  function hasActiveOpFilters() {
    const f = state.filters;
    return Boolean(f.search.trim() || f.fundos.length > 0 || f.etapa || f.status || f.kpi !== 'all');
  }

  function renderOpFilterChips() {
    const row = document.getElementById('op-active-chips');
    const fundos = state.filters.fundos;
    if (fundos.length === 0) {
      row.innerHTML = '';
      return;
    }

    row.innerHTML = fundos
      .map(
        (fundo) => `
        <span class="filter-chip">
          Fundo: ${escapeHtml(fundo)}
          <button type="button" data-remove-op-fund="${escapeHtml(fundo)}" aria-label="Remover fundo ${escapeHtml(fundo)}">×</button>
        </span>
      `
      )
      .join('');

    row.querySelectorAll('button[data-remove-op-fund]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-remove-op-fund');
        const idx = state.filters.fundos.indexOf(name);
        if (idx !== -1) state.filters.fundos.splice(idx, 1);
        populateFundSelects();
        renderKPIs();
        renderPipelineOverview();
        renderOperationsTable();
      });
    });
  }

  function renderOperationsTable() {
    renderOpFilterChips();
    const tbody = document.getElementById('operations-tbody');
    const filtered = getFilteredOperations();

    document.getElementById('ops-result-count').textContent =
      `${filtered.length} de ${state.operations.length} operações`;
    document.getElementById('btn-clear-filters').disabled = !hasActiveOpFilters();

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state">
              <strong>Nenhuma operação encontrada com os filtros atuais.</strong>
              <p>Ajuste os critérios de busca ou limpe os filtros para visualizar toda a esteira.</p>
              <button class="btn btn-secondary btn-sm" id="btn-empty-clear-ops">Limpar filtros</button>
            </div>
          </td>
        </tr>
      `;
      const btn = document.getElementById('btn-empty-clear-ops');
      if (btn) btn.addEventListener('click', clearOpFilters);
      return;
    }

    tbody.innerHTML = filtered
      .map((op) => {
        const eff = getEffectiveStatus(op);
        const st = getStageMeta(op.stage);
        const sInfo = statusInfo(eff);
        const isOverSla = eff !== 'concluida' && op.minutesStuck > state.slaMinutes;

        let rowCls = '';
        if (eff === 'erro_webhook') rowCls = 'row-danger';
        else if (eff === 'travada_sla') rowCls = 'row-warning';
        if (state.lastFlashedOpId === op.id) rowCls += ' row-new-flash';

        const segs = OFFICIAL_STAGES.map((stage) => {
          const vs = getStageVisualState(op, stage.num);
          let segCls = 'mini-seg';
          if (vs === 'green') segCls += ' done';
          else if (vs === 'red') segCls += ' err';
          else if (vs === 'yellow') segCls += ' warn';
          else if (vs === 'progress') segCls += ' active';
          return `<span class="${segCls}"></span>`;
        }).join('');

        let detHtml = `<span class="detection-tag detection-normal">✓ Fluxo normal</span>`;
        if (eff === 'travada_sla' || eff === 'erro_webhook') {
          const isReactive = op.detection === 'reactive';
          detHtml = `
            <button
              type="button"
              class="btn-client-chase ${isReactive ? 'is-reactive' : 'is-proactive'}"
              data-toggle-chase="${escapeHtml(op.id)}"
              title="${isReactive ? 'Clique para desmarcar cobrança do cliente (volta para Detecção Proativa)' : 'Clique se o cliente já cobrou esta operação — atualiza a métrica de Detecção Proativa'}"
            >
              <span>${isReactive ? '💬 Cliente cobrou · Sim' : '⚡ Cliente cobrou? · Não'}</span>
            </button>
          `;
        } else if (op.detection === 'proactive') {
          detHtml = `<span class="detection-tag detection-proactive">⚡ Proativa · Não cobrou</span>`;
        } else if (op.detection === 'reactive') {
          detHtml = `<span class="detection-tag detection-reactive">💬 Cliente cobrou</span>`;
        }

        const timeHtml =
          eff === 'concluida'
            ? `<span class="time-badge time-ok">—</span>`
            : `<span class="time-badge ${isOverSla ? 'time-over' : 'time-ok'}">${op.minutesStuck} min</span>`;

        const ticketPill = op.ticketId
          ? `<span class="badge badge-ticket-link">${escapeHtml(op.ticketId)}</span>`
          : '';

        return `
          <tr class="${rowCls}" data-op-id="${escapeHtml(op.id)}">
            <td>
              <div class="op-cell-id-row">
                <span class="op-id">${escapeHtml(op.id)}</span>
                <span class="op-val">${formatBRL(op.valor)}</span>
                ${ticketPill}
              </div>
              <div class="op-fundo">${escapeHtml(op.fundo)}</div>
              <div class="op-cedente">${escapeHtml(op.cedente)}</div>
            </td>
            <td>
              <div class="stage-cell-title">${st.num}. ${escapeHtml(st.name)}</div>
              <div class="mini-progress" aria-hidden="true">${segs}</div>
            </td>
            <td>
              <div class="status-stack">
                <span class="badge ${sInfo.cls}">
                  <span class="dot ${sInfo.dot}"></span>
                  ${escapeHtml(sInfo.label)}
                </span>
                ${detHtml}
              </div>
            </td>
            <td>${timeHtml}</td>
            <td>
              <div class="diag-quick">${escapeHtml(op.shortDiag)}</div>
            </td>
            <td class="col-action">
              <button class="btn ${eff === 'travada_sla' || eff === 'erro_webhook' ? 'btn-primary' : 'btn-secondary'} btn-sm btn-open-transitions" data-op-id="${escapeHtml(op.id)}">
                Ver Transições
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('tr[data-op-id]').forEach((row) => {
      row.addEventListener('click', () => {
        openTransitionsForOp(row.getAttribute('data-op-id'));
      });
    });

    tbody.querySelectorAll('.btn-open-transitions').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openTransitionsForOp(btn.getAttribute('data-op-id'));
      });
    });

    tbody.querySelectorAll('.btn-client-chase').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleClientChased(btn.getAttribute('data-toggle-chase'));
      });
    });
  }

  function toggleClientChased(opId) {
    const op = state.operations.find((o) => o.id === opId);
    if (!op) return;

    const wasReactive = op.detection === 'reactive';
    op.detection = wasReactive ? 'proactive' : 'reactive';
    renderAll();

    const scopedOps = getFundScopedOperations();
    const incidents = scopedOps.filter(
      (o) => o.detection === 'proactive' || o.detection === 'reactive'
    );
    const proactiveCount = incidents.filter((o) => o.detection === 'proactive').length;
    const pct = incidents.length ? Math.round((proactiveCount / incidents.length) * 100) : 100;

    if (op.detection === 'reactive') {
      showToast(
        `${op.id}: marcado como "Cliente cobrou". Detecção Proativa atualizada para ${pct}% (${proactiveCount}/${incidents.length}).`,
        'warning'
      );
    } else {
      showToast(
        `${op.id}: marcado como "Não cobrou" (Proativa). Detecção Proativa atualizada para ${pct}% (${proactiveCount}/${incidents.length}).`,
        'success'
      );
    }
  }

  // ============================================================
  // RENDER: VIEW 2 — TELA DE TRANSIÇÕES DA OPERAÇÃO
  // ============================================================
  function openTransitionsForOp(opId) {
    const op = state.operations.find((o) => o.id === opId) || state.operations[0];
    if (!op) return;

    state.selectedOpId = op.id;
    state.selectedStageNum = op.stage;

    const detailsEl = document.getElementById('tr-tech-details');
    if (detailsEl) detailsEl.open = false;

    switchView('transitions');
    renderTransitionsView();
  }

  function renderTransitionsView() {
    populateTransitionsOpSwitcher();
    const op = state.operations.find((o) => o.id === state.selectedOpId) || state.operations[0];
    if (!op) return;
    state.selectedOpId = op.id;

    const eff = getEffectiveStatus(op);
    const sInfo = statusInfo(eff);
    const currentStage = getStageMeta(op.stage);
    const selectedStage = getStageMeta(state.selectedStageNum || op.stage);
    const selectedVisual = getStageVisualState(op, selectedStage.num);

    // Enable "+10 min" button only for non-completed operations
    const advanceBtn = document.getElementById('btn-advance-clock');
    advanceBtn.disabled = eff === 'concluida';

    // 1. Operation Summary Banner
    const linkedTicketHtml = op.ticketId
      ? `<button class="badge badge-ticket-link" id="btn-tr-banner-ticket" style="cursor:pointer;">Ticket ${escapeHtml(op.ticketId)} ↗</button>`
      : '';

    const isStuckOrFailed = eff === 'travada_sla' || eff === 'erro_webhook';
    const isReactive = op.detection === 'reactive';
    const detControlHtml = isStuckOrFailed
      ? `
        <button
          type="button"
          class="btn-client-chase btn-client-chase-lg ${isReactive ? 'is-reactive' : 'is-proactive'}"
          id="btn-tr-toggle-chase"
          title="${isReactive ? 'Clique para desmarcar (volta para Proativa)' : 'Clique para registrar que o cliente já cobrou esta operação'}"
        >
          ${isReactive ? '💬 Sim · Cliente cobrou' : '⚡ Não · Proativa (clique se cobrou)'}
        </button>
      `
      : `<span class="tr-banner-stat-val ${op.detection === 'proactive' ? 'text-emerald' : ''}">${
          op.detection === 'proactive'
            ? '⚡ Proativa (não cobrou)'
            : op.detection === 'reactive'
              ? '💬 Cliente cobrou'
              : '✓ Monitoramento contínuo'
        }</span>`;

    document.getElementById('tr-op-banner').innerHTML = `
      <div class="tr-banner-main">
        <div class="tr-banner-top-row">
          <span class="tr-banner-id mono">${escapeHtml(op.id)}</span>
          <span class="badge ${sInfo.cls}"><span class="dot ${sInfo.dot}"></span>${escapeHtml(sInfo.label)}</span>
          ${linkedTicketHtml}
        </div>
        <h2 class="tr-banner-fundo">${escapeHtml(op.fundo)}</h2>
        <div class="tr-banner-sub">${escapeHtml(op.cedente)}</div>
      </div>

      <div class="tr-banner-stats">
        <div class="tr-banner-stat">
          <span class="tr-banner-stat-label">Valor</span>
          <span class="tr-banner-stat-val mono">${formatBRL(op.valor)}</span>
        </div>
        <div class="tr-banner-stat">
          <span class="tr-banner-stat-label">Etapa Atual</span>
          <span class="tr-banner-stat-val">${currentStage.num}. ${escapeHtml(currentStage.name)}</span>
        </div>
        <div class="tr-banner-stat">
          <span class="tr-banner-stat-label">Tempo na Etapa</span>
          <span class="tr-banner-stat-val mono ${eff === 'travada_sla' || eff === 'erro_webhook' ? 'text-warning' : ''}">${eff === 'concluida' ? 'Finalizada' : `${op.minutesStuck} min`}</span>
        </div>
        <div class="tr-banner-stat">
          <span class="tr-banner-stat-label">Cliente cobrou? (Métrica)</span>
          ${detControlHtml}
        </div>
      </div>
    `;

    const trChaseBtn = document.getElementById('btn-tr-toggle-chase');
    if (trChaseBtn) {
      trChaseBtn.addEventListener('click', () => toggleClientChased(op.id));
    }

    const bannerTicketBtn = document.getElementById('btn-tr-banner-ticket');
    if (bannerTicketBtn && op.ticketId) {
      bannerTicketBtn.addEventListener('click', () => {
        switchView('tickets');
        openTicketDetailModal(op.ticketId);
      });
    }

    // 2. Hero Horizontal 9-Stage Flow Diagram (matching uploaded sketch)
    const diagramEl = document.getElementById('tr-flow-diagram');
    const parts = [];

    OFFICIAL_STAGES.forEach((st, idx) => {
      const vs = getStageVisualState(op, st.num);
      const isSelected = selectedStage.num === st.num;

      let iconSvg = '';
      let metaPill = '';
      const dur = op.stageDurations && op.stageDurations[idx] ? op.stageDurations[idx] : 2;

      if (vs === 'green') {
        iconSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
        metaPill = `<span class="tr-stage-meta meta-pill-green">${dur} min</span>`;
      } else if (vs === 'yellow') {
        iconSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`;
        metaPill = `<span class="tr-stage-meta meta-pill-yellow">⚠ ${op.minutesStuck} min</span>`;
      } else if (vs === 'red') {
        iconSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
        metaPill = `<span class="tr-stage-meta meta-pill-red">Falhou</span>`;
      } else if (vs === 'progress') {
        iconSvg = `<span class="mono" style="font-size:15px;">${st.num}</span>`;
        metaPill = `<span class="tr-stage-meta meta-pill-progress">${op.minutesStuck} min</span>`;
      } else {
        iconSvg = `<span class="mono" style="font-size:15px;">${st.num}</span>`;
        metaPill = `<span class="tr-stage-meta meta-pill-pending">Aguardando</span>`;
      }

      parts.push(`
        <button class="tr-stage-btn st-${vs} ${isSelected ? 'is-selected' : ''}" data-tr-stage="${st.num}">
          <div class="tr-circle">${iconSvg}</div>
          <span class="tr-stage-name">${escapeHtml(st.name)}</span>
          ${metaPill}
        </button>
      `);

      // Directional arrow between nodes
      if (idx < OFFICIAL_STAGES.length - 1) {
        let arrCls = 'tr-arrow arr-pending';
        if (vs === 'green') arrCls = 'tr-arrow arr-green';
        else if (vs === 'yellow') arrCls = 'tr-arrow arr-yellow';
        else if (vs === 'red') arrCls = 'tr-arrow arr-red';

        parts.push(`
          <div class="${arrCls}" aria-hidden="true">
            <svg width="24" height="16" viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="2" y1="8" x2="23" y2="8"/>
              <polyline points="17 3 24 8 17 13"/>
            </svg>
          </div>
        `);
      }
    });

    diagramEl.innerHTML = parts.join('');
    diagramEl.querySelectorAll('.tr-stage-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedStageNum = Number(btn.getAttribute('data-tr-stage'));
        renderTransitionsView();
      });
    });

    document.getElementById('tr-diagram-progress').textContent =
      eff === 'concluida'
        ? '9 de 9 etapas concluídas (100%)'
        : `Etapa atual: ${currentStage.num}. ${currentStage.name} · Inspecionando: ${selectedStage.num}. ${selectedStage.name}`;

    // 3. Left Column: Insight Card (O que ocorreu / O que falta / Ação / Abrir Ticket)
    renderTransitionInsightCard(op, selectedStage, selectedVisual);

    // 4. Expandable Technical Log
    document.getElementById('tr-log-event').textContent = op.log.event;
    document.getElementById('tr-log-pills').innerHTML = `
      <span class="log-pill">HTTP: ${escapeHtml(op.log.httpStatus)}</span>
      <span class="log-pill">Código: ${escapeHtml(op.log.errorCode)}</span>
      <span class="log-pill">Timestamp: ${escapeHtml(op.log.timestamp)}</span>
    `;

    // 5. Right Column: Transition History
    renderTransitionSideColumn(op, selectedStage, selectedVisual);
  }

  function renderTransitionInsightCard(op, st, visualState) {
    const card = document.getElementById('tr-insight-card');
    const isCurrentStage = st.num === op.stage;

    const linkedTicketObj = op.ticketId ? state.tickets.find((t) => t.id === op.ticketId) : null;
    const linkedBanner = linkedTicketObj
      ? `
        <div class="tr-linked-ticket-banner">
          <span><strong>Ticket ${escapeHtml(linkedTicketObj.id)}</strong> aberto para <strong>${escapeHtml(linkedTicketObj.squad)}</strong> · Status: ${escapeHtml(ticketStatusInfo(linkedTicketObj.status).label)}</span>
          <button class="btn btn-secondary btn-xs" id="btn-tr-view-ticket">Acompanhar Ticket →</button>
        </div>
      `
      : '';

    // Caso 1: Etapa atual está AMARELA (Parada > SLA) ou VERMELHA (Falhou)
    if (isCurrentStage && (visualState === 'yellow' || visualState === 'red')) {
      const isYellow = visualState === 'yellow';
      card.className = `tr-insight-card ${isYellow ? 'tone-yellow' : 'tone-red'}`;

      const statePill = isYellow
        ? `<span class="badge badge-warning"><span class="dot dot-warning"></span>Estado Amarelo · Parada há ${op.minutesStuck} min</span>`
        : `<span class="badge badge-danger"><span class="dot dot-danger"></span>Estado Vermelho · Etapa Falhou</span>`;

      const missingHtml =
        op.missingItems && op.missingItems.length
          ? `<ul class="tr-missing-list">${op.missingItems
              .map((item) => `<li><span class="tr-missing-bullet">•</span><span>${escapeHtml(item)}</span></li>`)
              .join('')}</ul>`
          : `<p>Verifique o log técnico abaixo para acionar a engenharia.</p>`;

      let actionButtonsHtml = '';
      let actionHint = '';

      const isSantanderOutage = op.outageGroup === 'SANTANDER_API_DOWN' && isYellow;
      const santanderAffected = isSantanderOutage ? getSantanderOutageOps() : [];
      const santanderTotal = santanderAffected.reduce((sum, o) => sum + o.valor, 0);

      const outageCalloutHtml =
        isSantanderOutage && santanderAffected.length > 0
          ? `
            <div class="tr-outage-callout">
              <div class="tr-outage-callout-head">
                <span>⚠ Incidente Externo · API do Santander fora do ar</span>
                <span class="mono">${santanderAffected.length} operações na fila · ${formatBRL(santanderTotal)}</span>
              </div>
              <div class="tr-outage-callout-text">
                <strong>Nenhuma transação via Santander está conseguindo concluir a Liquidação.</strong> Não é um problema isolado desta operação — todas as listadas abaixo travaram pelo mesmo motivo (demais bancos como Bradesco seguem normais).</div>
              <div class="tr-affected-chips">
                ${santanderAffected
                  .map(
                    (a) =>
                      `<button type="button" class="tr-affected-chip ${a.id === op.id ? 'current' : ''}" data-jump-op="${escapeHtml(a.id)}">${escapeHtml(a.id)} · ${a.minutesStuck}m</button>`
                  )
                  .join('')}
              </div>
            </div>
          `
          : '';

      if (isSantanderOutage && santanderAffected.length > 1) {
        actionHint = `Quando a API do Santander voltar, reprocessar a fila libera as ${santanderAffected.length} operações juntas. Se precisar acionar Tech, abra um único ticket do incidente.`;
        actionButtonsHtml = `
          <button class="btn btn-secondary" id="btn-tr-open-ticket">Abrir Ticket do Incidente (${santanderAffected.length} ops)</button>
          <button class="btn btn-emerald" id="btn-tr-recover-santander">
            ↻ Reprocessar fila Santander (${santanderAffected.length}) <span class="v2-tag">v2</span>
          </button>
        `;
      } else if (op.canRetry) {
        actionHint = 'O time de IS pode tentar destravar diretamente agora. Se não resolver, abra um ticket para Tech nesta mesma tela.';
        actionButtonsHtml = `
          <button class="btn btn-secondary" id="btn-tr-open-ticket">Abrir Ticket para Tech</button>
          <button class="btn btn-emerald" id="btn-tr-retry">
            ↻ ${escapeHtml(op.retryActionLabel || 'Reprocessar etapa')} <span class="v2-tag">v2</span>
          </button>
        `;
      } else {
        actionHint = 'Não é possível resolver manualmente pelo time de IS. Abra o ticket para Tech aqui mesmo com o diagnóstico anexado.';
        actionButtonsHtml = `
          <button class="btn btn-primary" id="btn-tr-open-ticket">
            Abrir Ticket para Tech
          </button>
        `;
      }

      card.innerHTML = `
        <div class="tr-insight-top">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${statePill}
          </div>
          <span class="diagnosis-code mono">${escapeHtml(op.log.httpStatus)}</span>
        </div>

        <h3 class="tr-insight-title">${st.num}. ${escapeHtml(st.name)} — ${escapeHtml(op.diagTitle)}</h3>

        ${outageCalloutHtml}

        <div class="tr-two-blocks">
          <div class="tr-info-box">
            <div class="tr-info-box-label">O que ocorreu</div>
            <p>${escapeHtml(op.diagDescription)}</p>
          </div>
          <div class="tr-info-box">
            <div class="tr-info-box-label">O que falta para avançar</div>
            ${missingHtml}
          </div>
        </div>

        <div class="recommended-action-box">
          <div class="rec-label">Recomendação para o time de IS</div>
          <div class="rec-text">${escapeHtml(op.recommendedAction)}</div>
        </div>

        ${linkedBanner}

        <div class="tr-action-bar">
          <span class="tr-action-hint">${escapeHtml(actionHint)}</span>
          <div class="tr-action-buttons">${actionButtonsHtml}</div>
        </div>
      `;

      card.querySelectorAll('.tr-affected-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          openTransitionsForOp(chip.getAttribute('data-jump-op'));
        });
      });

      const ticketBtn = document.getElementById('btn-tr-open-ticket');
      if (ticketBtn) ticketBtn.addEventListener('click', () => openTicketModal(op));

      const retryBtn = document.getElementById('btn-tr-retry');
      if (retryBtn) retryBtn.addEventListener('click', () => handleRetryOperation(op));

      const recoverSantanderBtn = document.getElementById('btn-tr-recover-santander');
      if (recoverSantanderBtn) {
        recoverSantanderBtn.addEventListener('click', () => handleRecoverSantanderQueue(recoverSantanderBtn));
      }

      const viewTicketBtn = document.getElementById('btn-tr-view-ticket');
      if (viewTicketBtn && linkedTicketObj) {
        viewTicketBtn.addEventListener('click', () => {
          switchView('tickets');
          openTicketDetailModal(linkedTicketObj.id);
        });
      }
      return;
    }

    // Caso 2: Etapa atual em andamento dentro do SLA (< X min)
    if (isCurrentStage && visualState === 'progress') {
      card.className = 'tr-insight-card tone-progress';
      card.innerHTML = `
        <div class="tr-insight-top">
          <span class="badge badge-info"><span class="dot dot-info"></span>Em andamento · ${op.minutesStuck} min</span>
          <span class="diagnosis-code mono">${escapeHtml(op.log.httpStatus)}</span>
        </div>

        <h3 class="tr-insight-title">${st.num}. ${escapeHtml(st.name)} — ${escapeHtml(op.diagTitle)}</h3>

        <div class="tr-two-blocks">
          <div class="tr-info-box">
            <div class="tr-info-box-label">Status atual da transição</div>
            <p>${escapeHtml(op.diagDescription)}</p>
          </div>
          <div class="tr-info-box">
            <div class="tr-info-box-label">O que falta para concluir</div>
            <ul class="tr-missing-list">
              ${(op.missingItems || ['Aguardando resposta dentro do tempo esperado.'])
                .map((m) => `<li><span class="tr-missing-bullet" style="color:var(--info-soft);">•</span><span>${escapeHtml(m)}</span></li>`)
                .join('')}
            </ul>
          </div>
        </div>

        ${linkedBanner}

        <div class="tr-action-bar">
          <span class="tr-action-hint">Dica de demonstração: clique em <strong>"+10 min na etapa"</strong> no topo para ver esta etapa virar <strong>Amarela</strong> automaticamente.</span>
          <div class="tr-action-buttons">
            <button class="btn btn-secondary btn-sm" id="btn-tr-open-ticket">Abrir Ticket para Tech</button>
          </div>
        </div>
      `;
      document.getElementById('btn-tr-open-ticket').addEventListener('click', () => openTicketModal(op));
      const viewTicketBtn = document.getElementById('btn-tr-view-ticket');
      if (viewTicketBtn && linkedTicketObj) {
        viewTicketBtn.addEventListener('click', () => {
          switchView('tickets');
          openTicketDetailModal(linkedTicketObj.id);
        });
      }
      return;
    }

    // Caso 3: Etapa já concluída (VERDE)
    if (visualState === 'green') {
      const dur = op.stageDurations && op.stageDurations[st.num - 1] ? op.stageDurations[st.num - 1] : 2;
      card.className = 'tr-insight-card tone-green';
      card.innerHTML = `
        <div class="tr-insight-top">
          <span class="badge badge-success"><span class="dot dot-success"></span>Verde · Etapa Concluída (${dur} min)</span>
          <span class="diagnosis-code mono">200 OK</span>
        </div>

        <h3 class="tr-insight-title">${st.num}. ${escapeHtml(st.name)} — Transição concluída com sucesso</h3>

        <div class="tr-two-blocks">
          <div class="tr-info-box">
            <div class="tr-info-box-label">O que foi executado</div>
            <p>A etapa <strong>${st.num}. ${escapeHtml(st.name)}</strong> recebeu <em>${escapeHtml(st.input)}</em> e entregou <em>${escapeHtml(st.output)}</em> via ${escapeHtml(st.system)} em ${dur} min.</p>
          </div>
          <div class="tr-info-box">
            <div class="tr-info-box-label">Próximo passo no fluxo</div>
            <p>${
              st.num === 9
                ? 'Operação finalizada e incorporada ao estoque do fundo.'
                : `Transição liberada normalmente para a etapa <strong>${st.num + 1}. ${escapeHtml(getStageMeta(st.num + 1).name)}</strong>.`
            }</p>
          </div>
        </div>

        ${
          op.stage !== st.num && getEffectiveStatus(op) !== 'concluida'
            ? `<div class="tr-action-bar">
                <span class="tr-action-hint">Você está visualizando uma etapa já concluída. A operação está atualmente na etapa ${op.stage}. ${escapeHtml(getStageMeta(op.stage).name)}.</span>
                <div class="tr-action-buttons">
                  <button class="btn btn-secondary btn-sm" id="btn-jump-current-stage">Ir para etapa atual (${op.stage}. ${escapeHtml(getStageMeta(op.stage).name)}) →</button>
                </div>
              </div>`
            : ''
        }
      `;
      const jumpBtn = document.getElementById('btn-jump-current-stage');
      if (jumpBtn) {
        jumpBtn.addEventListener('click', () => {
          state.selectedStageNum = op.stage;
          renderTransitionsView();
        });
      }
      return;
    }

    // Caso 4: Etapa futura / Aguardando (CONTORNO BRANCO)
    card.className = 'tr-insight-card';
    card.innerHTML = `
      <div class="tr-insight-top">
        <span class="badge badge-neutral">⚪ Aguardando etapa anterior</span>
        <span class="diagnosis-code mono">Não iniciada</span>
      </div>

      <h3 class="tr-insight-title">${st.num}. ${escapeHtml(st.name)} — Ainda não iniciada</h3>

      <div class="tr-info-box">
        <div class="tr-info-box-label">Por que ainda não começou</div>
        <p>Esta etapa só será acionada automaticamente após a conclusão da etapa atual (<strong>${op.stage}. ${escapeHtml(getStageMeta(op.stage).name)}</strong>).</p>
      </div>

      <div class="tr-action-bar">
        <span class="tr-action-hint">Volte para a etapa travada para diagnosticar ou abrir ticket.</span>
        <div class="tr-action-buttons">
          <button class="btn btn-primary btn-sm" id="btn-jump-current-stage">Voltar para etapa atual (${op.stage}. ${escapeHtml(getStageMeta(op.stage).name)})</button>
        </div>
      </div>
    `;
    document.getElementById('btn-jump-current-stage').addEventListener('click', () => {
      state.selectedStageNum = op.stage;
      renderTransitionsView();
    });
  }

  function renderTransitionSideColumn(op) {
    // Build realistic transition history
    const eff = getEffectiveStatus(op);
    const events = [];
    const completedUntil = eff === 'concluida' ? 9 : op.stage - 1;

    for (let i = 1; i <= completedUntil; i++) {
      const sMeta = getStageMeta(i);
      const dur = op.stageDurations && op.stageDurations[i - 1] ? op.stageDurations[i - 1] : 2;
      events.push({
        dot: 'dot-success',
        title: `${sMeta.num}. ${sMeta.name} concluída`,
        sub: `${dur} min · ${i === 9 ? 'Finalizada no estoque' : 'Avançou sem pendências'}`
      });
    }

    if (eff !== 'concluida') {
      const curr = getStageMeta(op.stage);
      if (eff === 'travada_sla') {
        events.push({
          dot: 'dot-warning',
          title: `${curr.num}. ${curr.name} entrou em Amarelo (${op.minutesStuck} min)`,
          sub: `Parada acima do tempo esperado · Alerta disparado para IS`
        });
      } else if (eff === 'erro_webhook') {
        events.push({
          dot: 'dot-danger',
          title: `${curr.num}. ${curr.name} falhou (${op.log.httpStatus})`,
          sub: `Erro definitivo detectado · Requer atuação de Tech`
        });
      } else {
        events.push({
          dot: 'dot-info',
          title: `${curr.num}. ${curr.name} em processamento`,
          sub: `${op.minutesStuck} min decorridos · Dentro do tempo esperado`
        });
      }
    }

    if (op.ticketId) {
      events.push({
        dot: 'dot-info',
        title: `Ticket ${op.ticketId} aberto para Tech`,
        sub: `Contexto da transição e log JSON anexados automaticamente`
      });
    }

    events.reverse();
    document.getElementById('tr-history-count').textContent = `${events.length} eventos`;
    document.getElementById('tr-history-list').innerHTML = events
      .map(
        (ev) => `
        <div class="tr-hist-item">
          <span class="tr-hist-dot ${ev.dot}"></span>
          <div class="tr-hist-content">
            <div class="tr-hist-title">${escapeHtml(ev.title)}</div>
            <div class="tr-hist-sub">${escapeHtml(ev.sub)}</div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // Simular passagem de tempo (+10 min) para demonstrar o estado intermediário Amarelo ao vivo!
  function handleAdvanceClock() {
    const op = state.operations.find((o) => o.id === state.selectedOpId);
    if (!op || getEffectiveStatus(op) === 'concluida') return;

    const wasYellow = getEffectiveStatus(op) === 'travada_sla';
    op.minutesStuck += 10;
    const isNowYellow = getEffectiveStatus(op) === 'travada_sla';

    if (!wasYellow && isNowYellow) {
      const st = getStageMeta(op.stage);
      op.detection = 'proactive';
      op.canRetry = true;
      op.shortDiag = `Parada há ${op.minutesStuck} min em ${st.name}: acima do tempo esperado sem retorno de ${op.partner}.`;
      op.diagTitle = `${st.name} entrou em Amarelo (${op.minutesStuck} min)`;
      op.diagDescription = `A etapa ${st.num}. ${st.name} (${op.partner}) ultrapassou o tempo esperado sem avançar para a etapa seguinte. O sistema disparou o estado intermediário Amarelo automaticamente para o time de IS agir antes do cliente cobrar.`;
      op.missingItems = [
        `Retorno de confirmação de ${op.partner} (sem resposta há ${op.minutesStuck} min)`,
        `Reprocessamento da fila ou abertura de ticket para ${op.defaultSquad} caso persista`
      ];
      op.recommendedAction =
        'Tente o reprocessamento assistido abaixo ou abra um ticket para Tech nesta tela mesmo caso não avance.';
      op.log.httpStatus = 'Timeout (Sem retorno)';
      op.log.errorCode = 'STAGE_SLA_YELLOW_TRIGGERED';

      state.selectedStageNum = op.stage;
      renderAll();
      showToast(`${op.id} ultrapassou ${state.slaMinutes} min e entrou em Amarelo!`, 'warning');
    } else {
      renderAll();
      showToast(`Tempo na etapa atualizado para ${op.minutesStuck} min em ${op.id}.`, 'info');
    }
  }

  function handleRetryOperation(op) {
    const btn = document.getElementById('btn-tr-retry');
    if (!btn) return;

    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Reprocessando...`;

    setTimeout(() => {
      op.status = 'em_andamento';
      op.minutesStuck = 1;
      op.canRetry = false;
      op.shortDiag = `Reenvio disparado para ${op.partner} — aguardando confirmação (1 min).`;
      op.diagTitle = `Reprocessamento em andamento (${op.partner})`;
      op.diagDescription = `Reenvio assistido executado pelo analista de IS às ${getNowFormatted().split(' ')[1]}. A requisição foi aceita na fila de ${op.partner} e voltou a processar normalmente.`;
      op.missingItems = [`Aguardando confirmação automática de ${op.partner}`];
      op.recommendedAction =
        'Acompanhar confirmação automática. Caso volte a travar, retornará ao estado Amarelo.';
      op.log.httpStatus = '202 Accepted (Reenvio)';
      op.log.errorCode = 'RETRY_DISPATCHED';
      op.log.timestamp = new Date().toISOString();
      op.log.payload = {
        ...op.log.payload,
        http_status: 202,
        retry_dispatched_by: 'analista.is',
        status: 'REPROCESSING'
      };

      renderAll();
      showToast(`Reprocessamento iniciado para ${op.id} (${op.partner}). Etapa saiu do Amarelo!`, 'success');
    }, 950);
  }

  // ============================================================
  // MODAL: GERAR TICKET ESTRUTURADO PARA TECH
  // ============================================================
  let ticketModalOp = null;

  function openTicketModal(op) {
    ticketModalOp = op;
    const st = getStageMeta(op.stage);
    const eff = getEffectiveStatus(op);
    const isSantanderIncident = op.outageGroup === 'SANTANDER_API_DOWN' && eff === 'travada_sla';
    const santanderAffected = isSantanderIncident ? getSantanderOutageOps() : [];

    const shortErr = op.log.httpStatus !== '200 OK' ? op.log.httpStatus : op.diagTitle;
    const title =
      isSantanderIncident && santanderAffected.length > 1
        ? `[8. Liquidação] Queda API Santander — ${santanderAffected.length} operações retidas na fila`
        : `[${st.num}. ${st.name}] ${op.id} (${op.fundo}) — ${shortErr}`;

    const missingBlock =
      op.missingItems && op.missingItems.length
        ? `\n--- O que falta para avançar ---\n${op.missingItems.map((m) => `- ${m}`).join('\n')}\n`
        : '';

    const affectedBlock =
      isSantanderIncident && santanderAffected.length > 1
        ? `\n--- Operações Impactadas pela Queda da API Santander (${santanderAffected.length}) ---\n` +
          santanderAffected
            .map((a) => `- ${a.id} | ${a.fundo} | ${a.cedente} | ${formatBRL(a.valor)} | Parada há ${a.minutesStuck} min`)
            .join('\n') +
          `\nVolume total retido: ${formatBRL(santanderAffected.reduce((s, a) => s + a.valor, 0))}\n`
        : '';

    const desc = [
      `Operação: ${isSantanderIncident && santanderAffected.length > 1 ? santanderAffected.map((a) => a.id).join(', ') : op.id}`,
      `Fundo: ${op.fundo}`,
      `Cedente: ${op.cedente}`,
      `Valor: ${formatBRL(op.valor)}`,
      `Etapa: ${st.num}. ${st.name} (${op.partner})`,
      `Estado: ${statusInfo(eff).label} (${op.minutesStuck} min na etapa)`,
      `Detecção: ${op.detection === 'proactive' ? 'Proativa (antes do cliente)' : 'Reativa (cliente cobrou)'}`,
      affectedBlock,
      `--- O que ocorreu (Diagnóstico Automático) ---`,
      op.diagTitle,
      op.diagDescription,
      missingBlock,
      `--- Log Técnico do Webhook / API ---`,
      `Evento: ${op.log.event} | Status: ${op.log.httpStatus} | Código: ${op.log.errorCode}`,
      JSON.stringify(op.log.payload, null, 2)
    ].join('\n');

    document.getElementById('input-ticket-title').value = title;
    document.getElementById('input-ticket-priority').value = op.defaultPriority || 'Alta';
    document.getElementById('input-ticket-squad').value = op.defaultSquad || 'N2 Tech';
    document.getElementById('input-ticket-desc').value = desc;

    document.getElementById('ticket-modal-backdrop').classList.add('open');
    document.getElementById('ticket-modal').classList.add('open');
  }

  function closeTicketModal() {
    ticketModalOp = null;
    document.getElementById('ticket-modal-backdrop').classList.remove('open');
    document.getElementById('ticket-modal').classList.remove('open');
  }

  function handleTicketSubmit(e) {
    e.preventDefault();
    if (!ticketModalOp) return;

    const title = document.getElementById('input-ticket-title').value.trim();
    const priority = document.getElementById('input-ticket-priority').value;
    const squad = document.getElementById('input-ticket-squad').value;
    const description = document.getElementById('input-ticket-desc').value.trim();

    const newTicketId = `TCK-${state.nextTicketNum++}`;
    const newTicket = {
      id: newTicketId,
      opId: ticketModalOp.id,
      fundo: ticketModalOp.fundo,
      stage: ticketModalOp.stage,
      squad,
      priority,
      title,
      summary: ticketModalOp.shortDiag,
      description,
      status: 'aberto',
      createdAt: getNowFormatted()
    };

    state.tickets.unshift(newTicket);
    if (ticketModalOp.outageGroup === 'SANTANDER_API_DOWN') {
      getSantanderOutageOps().forEach((a) => {
        a.ticketId = newTicketId;
      });
    } else {
      ticketModalOp.ticketId = newTicketId;
    }

    closeTicketModal();
    renderAll();

    showToast(`Ticket ${newTicketId} aberto para ${squad} diretamente da tela de Transições!`, 'success', {
      label: 'Ver Ticket →',
      onClick: () => {
        switchView('tickets');
        openTicketDetailModal(newTicketId);
      }
    });
  }

  // ============================================================
  // VIEW 3: TICKETS PARA TECH (FILTROS MELHORADOS)
  // ============================================================
  function getFilteredTickets() {
    const f = state.ticketFilters;
    const q = f.search.trim().toLowerCase();

    return state.tickets.filter((t) => {
      if (f.fundos.length > 0 && !f.fundos.includes(t.fundo)) return false;
      if (f.priority && t.priority !== f.priority) return false;
      if (f.etapa && String(t.stage) !== f.etapa) return false;
      if (f.squad && t.squad !== f.squad) return false;
      if (f.status && t.status !== f.status) return false;

      if (q) {
        const stName = getStageMeta(t.stage).name;
        const hay = [t.id, t.opId, t.fundo, t.squad, t.title, t.summary, t.description, stName]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function hasActiveTicketFilters() {
    const f = state.ticketFilters;
    return Boolean(f.search.trim() || f.fundos.length > 0 || f.priority || f.etapa || f.squad || f.status);
  }

  function renderTicketsView() {
    const all = state.tickets;
    const scoped =
      state.ticketFilters.fundos.length > 0
        ? all.filter((t) => state.ticketFilters.fundos.includes(t.fundo))
        : all;
    document.getElementById('tck-stat-total').textContent = scoped.length;
    document.getElementById('tck-stat-open').textContent = scoped.filter((t) => t.status === 'aberto').length;
    document.getElementById('tck-stat-progress').textContent = scoped.filter((t) => t.status === 'em_analise').length;
    document.getElementById('tck-stat-resolved').textContent = scoped.filter((t) => t.status === 'resolvido').length;

    document.querySelectorAll('.summary-mini-card').forEach((card) => {
      const val = card.getAttribute('data-ticket-status-card');
      card.classList.toggle('active', state.ticketFilters.status === val);
    });

    renderTicketFilterChips();

    const filtered = getFilteredTickets();
    document.getElementById('tck-result-count').textContent = `${filtered.length} de ${all.length} tickets`;
    document.getElementById('btn-clear-tck-filters').disabled = !hasActiveTicketFilters();

    const tbody = document.getElementById('tickets-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <strong>Nenhum ticket encontrado para esta combinação de filtros.</strong>
              <p>Limpe os filtros para visualizar todos os tickets abertos para Tech.</p>
              <button class="btn btn-secondary btn-sm" id="btn-empty-clear-tck">Limpar filtros</button>
            </div>
          </td>
        </tr>
      `;
      const btn = document.getElementById('btn-empty-clear-tck');
      if (btn) btn.addEventListener('click', clearTicketFilters);
      return;
    }

    tbody.innerHTML = filtered
      .map((t) => {
        const st = getStageMeta(t.stage);
        const stBadge = ticketStatusInfo(t.status);
        const prioCls = t.priority === 'Alta' ? 'badge-danger' : 'badge-warning';

        return `
          <tr data-ticket-id="${escapeHtml(t.id)}">
            <td><span class="op-id">${escapeHtml(t.id)}</span></td>
            <td>
              <div class="op-id" style="font-size:12px;">${escapeHtml(t.opId)}</div>
              <div class="op-cedente">${escapeHtml(t.fundo)}</div>
            </td>
            <td><span class="badge badge-neutral">${st.num}. ${escapeHtml(st.name)}</span></td>
            <td><span style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(t.squad)}</span></td>
            <td><span class="badge ${prioCls}">${escapeHtml(t.priority)}</span></td>
            <td>
              <div class="diag-quick">
                <strong>${escapeHtml(t.title)}</strong><br/>
                <span>${escapeHtml(t.summary)}</span>
              </div>
            </td>
            <td><span class="badge ${stBadge.cls}">${escapeHtml(stBadge.label)}</span></td>
            <td class="mono" style="font-size:12px; color:var(--text-muted); white-space:nowrap;">${escapeHtml(t.createdAt)}</td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('tr[data-ticket-id]').forEach((row) => {
      row.addEventListener('click', () => {
        openTicketDetailModal(row.getAttribute('data-ticket-id'));
      });
    });
  }

  function renderTicketFilterChips() {
    const f = state.ticketFilters;
    const chips = [];
    if (f.search.trim()) chips.push({ key: 'search', value: '', label: `Busca: "${f.search.trim()}"` });
    f.fundos.forEach((fundo) => {
      chips.push({ key: 'fundo_item', value: fundo, label: `Fundo: ${fundo}` });
    });
    if (f.priority) chips.push({ key: 'priority', value: '', label: `Prioridade: ${f.priority}` });
    if (f.etapa) chips.push({ key: 'etapa', value: '', label: `Etapa: ${f.etapa}. ${getStageMeta(f.etapa).name}` });
    if (f.squad) chips.push({ key: 'squad', value: '', label: `Squad: ${f.squad}` });
    if (f.status) chips.push({ key: 'status', value: '', label: `Status: ${ticketStatusInfo(f.status).label}` });

    const row = document.getElementById('tck-active-chips');
    row.innerHTML = chips
      .map(
        (c) => `
        <span class="filter-chip">
          ${escapeHtml(c.label)}
          <button type="button" data-remove-tck-filter="${c.key}" data-remove-tck-val="${escapeHtml(c.value)}" aria-label="Remover filtro">×</button>
        </span>
      `
      )
      .join('');

    row.querySelectorAll('button[data-remove-tck-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-remove-tck-filter');
        if (key === 'fundo_item') {
          const val = btn.getAttribute('data-remove-tck-val');
          const idx = state.ticketFilters.fundos.indexOf(val);
          if (idx !== -1) state.ticketFilters.fundos.splice(idx, 1);
          populateFundSelects();
        } else {
          state.ticketFilters[key] = '';
        }
        syncTicketFilterInputs();
        renderTicketsView();
      });
    });
  }

  function syncTicketFilterInputs() {
    document.getElementById('tck-filter-search').value = state.ticketFilters.search;
    document.getElementById('tck-filter-priority').value = state.ticketFilters.priority;
    document.getElementById('tck-filter-etapa').value = state.ticketFilters.etapa;
    document.getElementById('tck-filter-squad').value = state.ticketFilters.squad;
    document.getElementById('tck-filter-status').value = state.ticketFilters.status;
  }

  // ============================================================
  // MODAL: DETALHE DO TICKET
  // ============================================================
  function openTicketDetailModal(ticketId) {
    const t = state.tickets.find((x) => x.id === ticketId);
    if (!t) return;
    state.activeTicketDetailId = t.id;

    const st = getStageMeta(t.stage);
    const stBadge = ticketStatusInfo(t.status);
    const prioCls = t.priority === 'Alta' ? 'badge-danger' : 'badge-warning';

    document.getElementById('td-badges').innerHTML = `
      <span class="op-id">${escapeHtml(t.id)}</span>
      <span class="badge ${prioCls}">Prioridade ${escapeHtml(t.priority)}</span>
      <span class="badge ${stBadge.cls}">${escapeHtml(stBadge.label)}</span>
      <span class="badge badge-neutral">${st.num}. ${escapeHtml(st.name)}</span>
    `;
    document.getElementById('td-title').textContent = t.title;

    const linkedOp = state.operations.find((o) => o.id === t.opId);

    document.getElementById('td-body').innerHTML = `
      <div class="td-status-bar">
        <div>
          <div class="meta-label" style="margin:0 0 2px;">Atualizar status do ticket</div>
          <div style="font-size:12px; color:var(--text-secondary);">Squad: <strong>${escapeHtml(t.squad)}</strong> · Criado em ${escapeHtml(t.createdAt)}</div>
        </div>
        <select class="select-control" id="td-status-select">
          <option value="aberto" ${t.status === 'aberto' ? 'selected' : ''}>Aberto</option>
          <option value="em_analise" ${t.status === 'em_analise' ? 'selected' : ''}>Em análise Tech</option>
          <option value="resolvido" ${t.status === 'resolvido' ? 'selected' : ''}>Resolvido</option>
        </select>
      </div>

      <div>
        <div class="form-label" style="margin-bottom:6px;">Contexto Técnico Anexado</div>
        <pre class="td-desc-pre mono">${escapeHtml(t.description)}</pre>
      </div>

      <div class="modal-footer" style="justify-content: space-between;">
        <div>
          ${
            linkedOp
              ? `<button class="btn btn-ghost btn-sm" id="btn-td-open-op">Ver transições de ${escapeHtml(linkedOp.id)} →</button>`
              : `<span class="text-muted" style="font-size:12px;">Operação ${escapeHtml(t.opId)} (histórico)</span>`
          }
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-td-copy">Copiar resumo</button>
          <button class="btn btn-primary btn-sm" id="btn-td-close">Concluir</button>
        </div>
      </div>
    `;

    document.getElementById('td-status-select').addEventListener('change', (e) => {
      t.status = e.target.value;
      renderAll();
      openTicketDetailModal(t.id);
      showToast(`Status do ticket ${t.id} atualizado para "${ticketStatusInfo(t.status).label}".`, 'info');
    });

    const openOpBtn = document.getElementById('btn-td-open-op');
    if (openOpBtn && linkedOp) {
      openOpBtn.addEventListener('click', () => {
        closeTicketDetailModal();
        openTransitionsForOp(linkedOp.id);
      });
    }

    document.getElementById('btn-td-copy').addEventListener('click', () => {
      copyText(`${t.title}\nSquad: ${t.squad} | Prioridade: ${t.priority}\n\n${t.description}`, `Resumo do ${t.id} copiado!`);
    });

    document.getElementById('btn-td-close').addEventListener('click', closeTicketDetailModal);

    document.getElementById('ticket-detail-backdrop').classList.add('open');
    document.getElementById('ticket-detail-modal').classList.add('open');
  }

  function closeTicketDetailModal() {
    state.activeTicketDetailId = null;
    document.getElementById('ticket-detail-backdrop').classList.remove('open');
    document.getElementById('ticket-detail-modal').classList.remove('open');
  }

  // ============================================================
  // LIVE DEMO: SIMULAR NOVO TRAVAMENTO + ALERTA PROATIVO SLACK
  // ============================================================
  function simulateNewIncident() {
    if (state.simQueue.length === 0) {
      showToast('Todos os cenários de demonstração já foram disparados. Clique em "Restaurar" para reiniciar.', 'info');
      return;
    }

    const nextOp = state.simQueue.shift();
    state.operations.unshift(nextOp);
    state.lastFlashedOpId = nextOp.id;

    switchView('monitor');
    clearOpFilters(true);
    renderAll();

    const st = getStageMeta(nextOp.stage);
    showToast(
      `Novo travamento detectado: ${nextOp.id} parada há ${nextOp.minutesStuck} min em ${st.num}. ${st.name}.`,
      'warning',
      { label: 'Ver Transições →', onClick: () => openTransitionsForOp(nextOp.id) }
    );

    setTimeout(() => {
      if (state.lastFlashedOpId === nextOp.id) {
        state.lastFlashedOpId = null;
      }
    }, 2500);
  }

  // ============================================================
  // GENERAL TOASTS
  // ============================================================
  function showToast(message, type = 'info', action = null) {
    const stack = document.getElementById('toast-stack');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (action) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-xs';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        toast.remove();
        action.onClick();
      });
      toast.appendChild(btn);
    }

    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 4600);
  }

  // ============================================================
  // NAVIGATION & RESET
  // ============================================================
  function switchView(viewName) {
    state.view = viewName;
    document.getElementById('view-monitor').classList.toggle('active', viewName === 'monitor');
    document.getElementById('view-transitions').classList.toggle('active', viewName === 'transitions');
    document.getElementById('view-tickets').classList.toggle('active', viewName === 'tickets');

    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      const target = btn.getAttribute('data-view');
      const isActive = target === viewName || (target === 'monitor' && viewName === 'transitions');
      btn.classList.toggle('active', isActive);
    });

    const titles = {
      monitor: 'Monitor da Esteira',
      transitions: 'Transições da Operação',
      tickets: 'Tickets para Tech'
    };
    const title = titles[viewName] || 'Monitoramento';
    document.getElementById('header-title').textContent = title;
  }

  function clearOpFilters(silent = false) {
    state.filters = { search: '', fundos: [], etapa: '', status: '', kpi: 'all' };
    document.getElementById('filter-search').value = '';
    document.getElementById('op-fund-search').value = '';
    document.getElementById('filter-etapa').value = '';
    document.getElementById('filter-status').value = '';
    closeAllMultiSelects();
    if (!silent) renderAll();
  }

  function clearTicketFilters() {
    state.ticketFilters = { search: '', fundos: [], priority: '', etapa: '', squad: '', status: '' };
    document.getElementById('tck-fund-search').value = '';
    syncTicketFilterInputs();
    populateFundSelects();
    closeAllMultiSelects();
    renderTicketsView();
  }

  function resetDemo() {
    closeTicketModal();
    closeTicketDetailModal();
    state.slaMinutes = 12;
    state.operations = getInitialOperations();
    state.tickets = getInitialTickets();
    state.simQueue = getSimulatedIncidentsQueue();
    state.nextTicketNum = 419;
    state.selectedOpId = 'OP-8841';
    state.selectedStageNum = 6;
    state.lastFlashedOpId = null;
    clearOpFilters(true);
    clearTicketFilters();
    switchView('monitor');
    renderAll();
    showToast('Cenário inicial da demonstração restaurado.', 'info');
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar').classList.remove('mobile-open');
  }

  // ============================================================
  // MASTER RENDER & EVENT BINDING
  // ============================================================
  function renderAll() {
    populateFundSelects();
    renderSidebar();
    renderKPIs();
    renderSantanderIncidentBanner();
    renderPipelineOverview();
    renderOperationsTable();
    renderTransitionsView();
    renderTicketsView();
  }

  function bindEvents() {
    // Sidebar nav
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        switchView(view);
        if (view === 'transitions') renderTransitionsView();
        closeMobileSidebar();
      });
    });

    // Mobile sidebar toggle
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('mobile-open');
    });

    // Header actions
    document.getElementById('btn-simulate').addEventListener('click', simulateNewIncident);
    document.getElementById('btn-reset-demo').addEventListener('click', resetDemo);

    // Transitions view controls
    document.getElementById('btn-back-to-monitor').addEventListener('click', () => {
      switchView('monitor');
    });

    document.getElementById('tr-op-switcher').addEventListener('change', (e) => {
      openTransitionsForOp(e.target.value);
    });

    document.getElementById('btn-advance-clock').addEventListener('click', handleAdvanceClock);

    // KPI filter clicks
    document.querySelectorAll('.kpi-card').forEach((card) => {
      card.addEventListener('click', () => {
        const key = card.getAttribute('data-kpi-filter');
        if (key === 'all') {
          clearOpFilters();
          return;
        }
        state.filters.kpi = state.filters.kpi === key ? 'all' : key;
        renderAll();
      });
    });

    // Multi-select fund dropdowns (Monitor + Tickets)
    function bindFundMultiSelect({ rootId, triggerId, searchId, selectAllId, clearId, getAllItems, getSelected, onUpdate }) {
      const root = document.getElementById(rootId);
      const trigger = document.getElementById(triggerId);
      const search = document.getElementById(searchId);

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !root.classList.contains('open');
        closeAllMultiSelects(willOpen ? rootId : null);
        root.classList.toggle('open', willOpen);
        trigger.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) search.focus();
      });

      root.addEventListener('click', (e) => e.stopPropagation());

      search.addEventListener('input', () => {
        populateFundSelects();
      });

      document.getElementById(selectAllId).addEventListener('click', () => {
        const allFunds = Array.from(new Set(getAllItems().map((x) => x.fundo))).sort();
        const sel = getSelected();
        sel.length = 0;
        allFunds.forEach((f) => sel.push(f));
        populateFundSelects();
        onUpdate();
      });

      document.getElementById(clearId).addEventListener('click', () => {
        getSelected().length = 0;
        search.value = '';
        populateFundSelects();
        onUpdate();
      });
    }

    bindFundMultiSelect({
      rootId: 'op-fund-multiselect',
      triggerId: 'op-fund-trigger',
      searchId: 'op-fund-search',
      selectAllId: 'op-fund-select-all',
      clearId: 'op-fund-clear',
      getAllItems: () => state.operations,
      getSelected: () => state.filters.fundos,
      onUpdate: () => {
        renderKPIs();
        renderPipelineOverview();
        renderOperationsTable();
      }
    });

    bindFundMultiSelect({
      rootId: 'tck-fund-multiselect',
      triggerId: 'tck-fund-trigger',
      searchId: 'tck-fund-search',
      selectAllId: 'tck-fund-select-all',
      clearId: 'tck-fund-clear',
      getAllItems: () => state.tickets,
      getSelected: () => state.ticketFilters.fundos,
      onUpdate: () => renderTicketsView()
    });

    document.addEventListener('click', () => closeAllMultiSelects());

    // Operation filters
    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderOperationsTable();
    });
    document.getElementById('filter-etapa').addEventListener('change', (e) => {
      state.filters.etapa = e.target.value;
      renderPipelineOverview();
      renderOperationsTable();
    });
    document.getElementById('filter-status').addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      renderOperationsTable();
    });
    document.getElementById('btn-clear-filters').addEventListener('click', () => clearOpFilters());

    // Ticket summary cards
    document.querySelectorAll('.summary-mini-card').forEach((card) => {
      card.addEventListener('click', () => {
        const statusVal = card.getAttribute('data-ticket-status-card');
        state.ticketFilters.status = statusVal;
        document.getElementById('tck-filter-status').value = statusVal;
        renderTicketsView();
      });
    });

    // Ticket filters
    document.getElementById('tck-filter-search').addEventListener('input', (e) => {
      state.ticketFilters.search = e.target.value;
      renderTicketsView();
    });
    document.getElementById('tck-filter-priority').addEventListener('change', (e) => {
      state.ticketFilters.priority = e.target.value;
      renderTicketsView();
    });
    document.getElementById('tck-filter-etapa').addEventListener('change', (e) => {
      state.ticketFilters.etapa = e.target.value;
      renderTicketsView();
    });
    document.getElementById('tck-filter-squad').addEventListener('change', (e) => {
      state.ticketFilters.squad = e.target.value;
      renderTicketsView();
    });
    document.getElementById('tck-filter-status').addEventListener('change', (e) => {
      state.ticketFilters.status = e.target.value;
      renderTicketsView();
    });
    document.getElementById('btn-clear-tck-filters').addEventListener('click', clearTicketFilters);

    // Ticket creation modal
    document.getElementById('btn-close-ticket-modal').addEventListener('click', closeTicketModal);
    document.getElementById('ticket-modal-backdrop').addEventListener('click', closeTicketModal);
    document.getElementById('ticket-form').addEventListener('submit', handleTicketSubmit);
    document.getElementById('btn-copy-ticket-summary').addEventListener('click', () => {
      const title = document.getElementById('input-ticket-title').value;
      const priority = document.getElementById('input-ticket-priority').value;
      const squad = document.getElementById('input-ticket-squad').value;
      const desc = document.getElementById('input-ticket-desc').value;
      const full = `*${title}*\nPrioridade: ${priority} | Squad: ${squad}\n\n${desc}`;
      copyText(full, 'Resumo técnico copiado! Pronto para colar no Slack ou ferramenta de tickets.');
    });

    // Ticket detail modal
    document.getElementById('btn-close-td-modal').addEventListener('click', closeTicketDetailModal);
    document.getElementById('ticket-detail-backdrop').addEventListener('click', closeTicketDetailModal);

    // Escape closes modals & multi-select popovers
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMultiSelects();
        if (document.getElementById('ticket-modal').classList.contains('open')) {
          closeTicketModal();
        } else if (document.getElementById('ticket-detail-modal').classList.contains('open')) {
          closeTicketDetailModal();
        }
      }
    });
  }

  // Init
  populateStageSelects();
  bindEvents();
  renderAll();
})();
