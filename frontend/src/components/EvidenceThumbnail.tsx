import { useEffect, useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { api, getApiErrorMessage } from '../services/api'
import type { EvidenciaFoto } from '../types'

export function EvidenceThumbnail({ evidence }: { evidence: EvidenciaFoto }) {
  const [imageUrl, setImageUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let objectUrl = ''
    setImageUrl('')
    setError('')
    api.getEvidenceImage(evidence.urlArquivo)
      .then((blob) => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setImageUrl(objectUrl)
      })
      .catch((imageError: unknown) => {
        if (active) setError(getApiErrorMessage(imageError, 'Falha ao carregar imagem.'))
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [evidence.urlArquivo])

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {imageUrl ? (
        <img src={imageUrl} alt={`Evidência ${evidence.etapa}`} className="h-32 w-full object-cover" />
      ) : (
        <div className="grid h-32 place-items-center bg-slate-100 text-slate-400" title={error || 'Carregando imagem'}>
          <ImageIcon size={22} />
        </div>
      )}
      <div className="px-2.5 py-2">
        <p className="truncate text-[11px] font-semibold text-slate-700">{evidence.etapa}</p>
        <p className="text-[10px] text-slate-400">{error || new Date(evidence.dataUpload).toLocaleString('pt-BR')}</p>
      </div>
    </div>
  )
}
