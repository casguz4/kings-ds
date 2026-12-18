-- Kings DS for Neovim. Generated from the kings-ds tokens by plugins/neovim.ts: edit those, not this file.
local M = {}

---@class kings.Options
---@field transparent? boolean Leave the editor background unset, so the terminal's background shows through.

---@type kings.Options
M.options = { transparent = false }

---@param opts? kings.Options
function M.setup(opts)
  M.options = vim.tbl_extend('force', M.options, opts or {})
end

--- Paint every group from the palette that matches 'background'. `:colorscheme kings` calls this, and Neovim calls
--- it again when 'background' changes.
function M.load()
  if vim.g.colors_name then
    vim.cmd.highlight 'clear'
  end
  vim.g.colors_name = 'kings'

  local colors = require('kings.palette')[vim.o.background == 'light' and 'light' or 'dark']
  for name, group in pairs(require 'kings.groups') do
    local hl = {}
    for key, value in pairs(group) do
      if key == 'fg' or key == 'bg' or key == 'sp' then
        if not (M.options.transparent and key == 'bg' and value == 'bg') then
          hl[key] = colors[value]
        end
      else
        hl[key] = value
      end
    end
    vim.api.nvim_set_hl(0, name, hl)
  end
  for slot = 0, 15 do
    vim.g['terminal_color_' .. slot] = colors['ansi.' .. slot]
  end
end

return M
