-- Headless helper for test/neovim.test.ts. Loads the colorscheme the way the test asks (KINGS_TEST, as JSON) and
-- prints every Kings group, as Neovim reports it, as JSON on stdout.
local test = vim.json.decode(vim.env.KINGS_TEST)
require('kings').setup { transparent = test.transparent }
vim.o.background = test.first
vim.cmd.colorscheme 'kings'
-- Neovim reloads the colorscheme when 'background' changes, so this repaints it in the other theme.
vim.o.background = test.background

local groups = {}
for name in pairs(require 'kings.groups') do
  local hl = vim.api.nvim_get_hl(0, { name = name, link = true })
  hl.cterm = nil
  groups[name] = hl
end
local terminal = {}
for slot = 0, 15 do
  terminal[slot + 1] = vim.g['terminal_color_' .. slot]
end
io.stdout:write(vim.json.encode {
  colors_name = vim.g.colors_name,
  errmsg = vim.v.errmsg,
  groups = groups,
  terminal = terminal,
})
