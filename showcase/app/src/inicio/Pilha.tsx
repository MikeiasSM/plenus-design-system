import { Badge, Button, InputText, Text } from '@plenustech/design-system';

const AMOSTRAS = [10, 30, 40, 50, 80];

/** As quatro camadas de um produto feito com o Design System, em perspectiva: só enfeite, fora da leitura e do foco. */
export function Pilha() {
  return (
    <div aria-hidden="true" className="inicio-palco" inert>
      <div className="pilha">
        <div className="camada camada-1">
          <div className="inicio-amostras">
            {AMOSTRAS.map((passo) => (
              <i key={passo} style={{ background: `var(--pl-palette-${passo})` }} />
            ))}
          </div>
          <div className="tipos">
            <span className="tipo-grande">Aa</span>
            <Text variant="code">--pl-color-primary</Text>
          </div>
          <Text className="camada-rotulo" tone="secondary" variant="micro">
            Tokens
          </Text>
        </div>
        <div className="camada camada-2">
          <div className="camada-linha">
            <Button size="sm">Salvar</Button>
            <Button size="sm" variant="secondary">
              Cancelar
            </Button>
            <Badge tone="success">Pago</Badge>
          </div>
          <InputText defaultValue="Comércio Aurora" label="Cliente" size="sm" tabIndex={-1} />
          <Text className="camada-rotulo" tone="secondary" variant="micro">
            Componentes
          </Text>
        </div>
        <div className="camada camada-3">
          <div className="camada-linha camada-linha-entre">
            <Text variant="label">Pedido 1042</Text>
            <Badge tone="warning">Pendente</Badge>
          </div>
          <div className="camada-linha camada-linha-entre">
            <div>
              <Text tone="secondary" variant="micro">
                Total
              </Text>
              <Text as="div" variant="label">
                R$ 4.820,00
              </Text>
            </div>
            <div>
              <Text tone="secondary" variant="micro">
                Entrega
              </Text>
              <Text as="div" variant="label">
                22/12
              </Text>
            </div>
          </div>
          <Button size="sm">Aprovar</Button>
          <Text className="camada-rotulo" tone="secondary" variant="micro">
            Composição
          </Text>
        </div>
        <div className="camada camada-4">
          <div className="tela">
            <div className="tela-menu">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="tela-linhas">
              {[0, 1, 2, 3, 4, 5].map((linha) => (
                <div key={linha}>
                  <i />
                  <b />
                </div>
              ))}
            </div>
          </div>
          <Text className="camada-rotulo" tone="secondary" variant="micro">
            Produto
          </Text>
        </div>
      </div>
    </div>
  );
}
