interface Props {
  message?: string
  onLogin: () => void
}

export default function LoginGate({ message = '로그인 후 이용 가능합니다', onLogin }: Props) {
  return (
    <div className="text-center py-10 text-gray-400 text-sm">
      <p className="mb-3">{message}</p>
      <button onClick={onLogin} className="btn-secondary text-sm px-4 py-1.5">로그인</button>
    </div>
  )
}
