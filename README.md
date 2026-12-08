# Apostolado Cotidiano

Site com iniciativas de apostolado e ações de caridade que precisam de apoio.

Publicado com GitHub Pages em https://apostoladocotidiano.com.br

- `index.html`: a página (HTML, CSS e JS em um único arquivo)
- `img/`: imagens das iniciativas
- `CNAME`: domínio próprio do GitHub Pages

## Formulário "Fale com a gente" (Google Apps Script)

O formulário funciona como no projeto Cartinhas de Natal: o site envia a mensagem para um **Google Apps Script**, que manda o e-mail (com formatação, imagens e anexos) sem a pessoa sair da página. O e-mail de destino fica só no script, nunca no site.

1. Entre em https://script.google.com com a conta Google que vai enviar os e-mails e clique em **Novo projeto**. Dê o nome "Apostolado Cotidiano - Formulário".
2. Apague o que estiver no `Código.gs` e cole o conteúdo de [apps-script/Code.gs](apps-script/Code.gs).
3. Na linha `DESTINO: ''`, coloque entre as aspas o e-mail que deve receber as mensagens. Salve.
4. Escolha a função **testarEnvio** > **Executar** > Revisar permissões > escolha a conta > Avançado > Acessar (não seguro) > Permitir. Deve chegar um e-mail de teste.
5. **Implantar > Nova implantação** > engrenagem > **App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Implantar.
6. Copie o **URL do app da Web** (termina em `/exec`) e coloque na linha `const API_URL='';` do `index.html` (ou mande para o Claude).

Se mudar o Code.gs depois: **Implantar > Gerenciar implantações > editar (lápis) > Versão: Nova versão**, para o link `/exec` continuar o mesmo.
Limite do Gmail gratuito: 100 e-mails por dia.

## Endereços sem # (ex.: apostoladocotidiano.com.br/oculos)

Cada iniciativa tem um endereço limpo. O GitHub Pages serve `/oculos` a partir de `oculos.html`, que é uma cópia do `index.html` com título, descrição e imagem próprios (para a prévia do link no WhatsApp). O `404.html` mostra a página inicial para endereços que não existem mais.

Depois de qualquer mudança no `index.html`, rode `python3 tools/gerar-paginas.py` para atualizar essas cópias.
